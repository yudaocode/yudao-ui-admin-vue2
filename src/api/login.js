import request from '@/utils/request'
import { getRefreshToken } from '@/utils/auth'
import service from '@/utils/request'

export const AuthQrcodeStatusEnum = { WAITING: 0, CONFIRMED: 1 }

// 沿用登录页已选择的租户，不携带旧登录态。
export function createQrcode() {
  return request({
    url: '/system/auth/create-qrcode',
    method: 'post',
    headers: { isToken: false }
  })
}

export function pollQrcode(data) {
  return request({
    url: '/system/auth/qrcode-login',
    method: 'post',
    data,
    headers: { isToken: false }
  })
}

// 使用租户名，获得租户编号
export function getTenantIdByName(name) {
  return request({
    url: '/system/tenant/get-id-by-name?name=' + name,
    method: 'get'
  })
}

// 根据域名，获得租户信息
export function getTenantByWebsite(website) {
  return request({
    url: '/system/tenant/get-by-website?website=' + encodeURIComponent(website),
    method: 'get'
  })
}

// 登录方法
export function login(username, password, captchaVerification, socialType, socialCode, socialState) {
  const data = {
    username,
    password,
    captchaVerification,
    // 社交相关
    socialType,
    socialCode,
    socialState
  }
  return request({
    url: '/system/auth/login',
    method: 'post',
    data: data,
    headers: {
      isEncrypt: false
    }
  })
}

// 获取用户详细信息
export function getInfo() {
  return request({
    url: '/system/auth/get-permission-info',
    method: 'get'
  })
}

// 退出方法
export function logout() {
  return request({
    url: '/system/auth/logout',
    method: 'post'
  })
}

// 社交授权的跳转
export function socialAuthRedirect(type, redirectUri) {
  return request({
    url: '/system/auth/social-auth-redirect?type=' + type + '&redirectUri=' + redirectUri,
    method: 'get'
  })
}

// 社交快捷登录，使用 code 授权码
export function socialLogin(type, code, state) {
  return request({
    url: '/system/auth/social-login',
    method: 'post',
    data: {
      type,
      code,
      state
    }
  })
}

// 获取登录验证码
export function sendSmsCode(mobile, scene, captchaVerification) {
  return request({
    url: '/system/auth/send-sms-code',
    method: 'post',
    data: {
      mobile,
      scene,
      captchaVerification
    }
  })
}

// 短信验证码登录
export function smsLogin(mobile, code) {
  return request({
    url: '/system/auth/sms-login',
    method: 'post',
    data: {
      mobile,
      code
    }
  })
}

// 注册用户
export function register(data) {
  return request({
    url: '/system/auth/register',
    method: 'post',
    data
  })
}

// 通过短信重置密码
export function smsResetPassword(data) {
  return request({
    url: '/system/auth/reset-password',
    method: 'post',
    data
  })
}

// 刷新访问令牌
export function refreshToken(refreshTokenValue = getRefreshToken()) {
  return service({
    url: '/system/auth/refresh-token?refreshToken=' + refreshTokenValue,
    method: 'post',
    headers: { isToken: false }
  })
}

// ========== OAUTH 2.0 相关 ==========

export function getAuthorize(clientId) {
  return request({
    url: '/system/oauth2/authorize?clientId=' + clientId,
    method: 'get'
  })
}

export function authorize(responseType, clientId, redirectUri, state,
  autoApprove, checkedScopes, uncheckedScopes) {
  // 构建 scopes
  const scopes = {}
  for (const scope of checkedScopes) {
    scopes[scope] = true
  }
  for (const scope of uncheckedScopes) {
    scopes[scope] = false
  }
  // 发起请求
  return service({
    url: '/system/oauth2/authorize',
    headers: {
      'Content-type': 'application/x-www-form-urlencoded'
    },
    params: {
      response_type: responseType,
      client_id: clientId,
      redirect_uri: redirectUri,
      state: state,
      auto_approve: autoApprove,
      scope: JSON.stringify(scopes)
    },
    method: 'post'
  })
}

// 获取验证图片  以及token
export function reqGet(data) {
  return request({
    url: 'system/captcha/get',
    method: 'post',
    data
  })
}

// 滑动或者点选验证
export function reqCheck(data) {
  return request({
    url: '/system/captcha/check',
    method: 'post',
    data
  })
}

export class socialBindLogin {
}
