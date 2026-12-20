import router from './router'
import store from './store'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import { getAccessToken, removeToken } from '@/utils/auth'
import { isRelogin, getTokenVersion } from '@/utils/request'

NProgress.configure({ showSpinner: false })

// 增加三方登陆 update by 芋艿
const whiteList = ['/login', '/social-login', '/auth-redirect', '/bind', '/register', '/oauthLogin/gitee']
let permissionInit
let navigationSequence = 0
let initializedToken
let initializedTokenVersion = 0

function clearPermissionState() {
  store.commit('SET_ROLES', [])
  store.commit('SET_PERMISSIONS', [])
  store.commit('SET_ID', 0)
  store.commit('SET_DEPT_ID', undefined)
}

function initializePermissions(accessToken) {
  isRelogin.show = true
  const entry = { token: accessToken, tokenVersion: getTokenVersion(), promise: null, cancelled: false }
  const initPromise = store.dispatch('GetInfo').then(userInfo => {
    if (entry.cancelled) throw new Error('权限初始化已取消')
    const currentTokenVersion = getTokenVersion()
    const currentToken = getAccessToken()
    if (currentToken !== entry.token) {
      if (currentTokenVersion === entry.tokenVersion) throw new Error('登录会话已切换')
      entry.token = currentToken
      entry.tokenVersion = currentTokenVersion
    }
    // 用户信息确认成功后再加载字典，避免匿名请求触发重复登录提示
    return store.dispatch('dict/loadDictDatas', { clearOnFailure: true }).catch(error => {
      const message = String(error && (error.message || error))
      if (error && (error.code === 401 || error.response?.data?.code === 401) || /会话|令牌|登录状态|重新登录/.test(message)) throw error
      // 字典接口是页面辅助数据，临时失败时保留已确认的登录状态
      console.error('字典初始化失败:', error)
    }).then(() => userInfo)
  }).then(userInfo => {
    // 触发 GenerateRoutes 事件时，将 menus 菜单树传递进去
    return store.dispatch('GenerateRoutes', userInfo.menus).then(accessRoutes => {
      if (entry.cancelled || getAccessToken() !== entry.token) throw new Error('登录会话已切换')
      // 根据 roles 权限生成可访问的路由表
      router.addRoutes(accessRoutes)
      initializedToken = entry.token
      initializedTokenVersion = entry.tokenVersion
      return accessRoutes
    })
  })
  entry.promise = initPromise.finally(() => {
    if (permissionInit === entry) {
      permissionInit = undefined
      isRelogin.show = false
    }
  })
  permissionInit = entry
  return entry
}

router.beforeEach((to, from, next) => {
  if (to.name === 'ReportAjShareLink') {
    return next()
  }
  const currentNavigation = ++navigationSequence
  NProgress.start()
  const accessToken = getAccessToken()
  if (accessToken) {
    to.meta.title && store.dispatch('settings/setTitle', to.meta.title)
    /* has token*/
    if (to.path === '/login') {
      next({ path: '/' })
      NProgress.done()
    } else {
      // 权限初始化期间复用同一个 Promise，避免并发导航重复拉取用户信息和动态路由
      if (permissionInit && permissionInit.token !== accessToken && getTokenVersion() === permissionInit.tokenVersion) {
        permissionInit.cancelled = true
        permissionInit = undefined
        clearPermissionState()
        initializedToken = undefined
        initializedTokenVersion = 0
        location.reload()
        return
      }
      if (store.getters.roles.length === 0 || permissionInit || initializedToken !== accessToken || initializedTokenVersion !== getTokenVersion()) {
        const initEntry = permissionInit || initializePermissions(accessToken)
        initEntry.promise.then(() => {
          if (currentNavigation !== navigationSequence) return next(false)
          if (getAccessToken() !== initEntry.token) {
            location.reload()
            return
          }
          next({ ...to, replace: true })
        }).catch(error => {
          if (currentNavigation !== navigationSequence) return next(false)
          // 其他标签页已重新登录时，保留新账号的登录状态并重新进入当前路由
          const currentToken = getAccessToken()
          if (currentToken && currentToken !== initEntry.token) {
            location.reload()
            return
          }
          // 初始化失败时直接清理本地登录状态，避免登出接口异常阻塞路由
          console.error('权限初始化失败:', error)
          isRelogin.show = false
          clearPermissionState()
          initializedToken = undefined
          initializedTokenVersion = 0
          removeToken()
          next({ path: '/login', query: { redirect: to.fullPath }, replace: true })
          NProgress.done()
        })
      } else {
        next()
      }
    }
  } else {
    // 没有token，清理可能由跨标签登录遗留的本地权限状态
    if (store.getters.roles.length > 0 || initializedToken) {
      clearPermissionState()
      initializedToken = undefined
      initializedTokenVersion = 0
    }
    // 没有token
    // TODO @AI：PmsKnowledgeDocumentShare 使用 path，白名单噢；
    if (whiteList.indexOf(to.path) !== -1 || to.name === 'PmsKnowledgeDocumentShare') {
      // 在免登录白名单，直接进入
      next()
    } else {
      const redirect = encodeURIComponent(to.fullPath) // 编码 URI，保证跳转回原页面
      next(`/login?redirect=${redirect}`) // 否则全部重定向到登录页
      NProgress.done()
    }
  }
})

router.afterEach(() => {
  NProgress.done()
})
