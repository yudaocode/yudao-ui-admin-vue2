import { getTenantByWebsite } from '@/api/login'
import { getTenantList } from '@/api/system/tenant'
import { getTenantId, setTenantId } from '@/utils/auth'
import { getTenantEnable } from '@/utils/ruoyi'

export default {
  data() {
    return {
      tenantEnable: getTenantEnable(),
      tenantList: []
    }
  },
  methods: {
    getLoginRedirect(path) {
      return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !path.includes('\\') ? path : '/'
    },
    /** 按授权租户、域名、上次登录和默认租户的顺序选择启用的租户 */
    async loadLoginTenants(preferred) {
      if (!this.tenantEnable) return
      const previous = getTenantId()
      try {
        const [list, website] = await Promise.all([
          getTenantList(),
          getTenantByWebsite(location.host).catch(() => null)
        ])
        this.tenantList = list.data
        const name = this.loginForm.tenantName || process.env.VUE_APP_DEFAULT_LOGIN_TENANT
        const ids = [preferred, website?.data?.id, previous, this.tenantList.find(item => item.name === name)?.id]
        const id = ids.find(value => value != null && this.tenantList.some(item => String(item.id) === String(value)))
        if (id != null) this.selectTenant(id)
      } catch {
        this.$message.error('租户列表加载失败，请刷新后重试')
      }
    },
    selectTenant(id) {
      const tenant = this.tenantList.find(item => String(item.id) === String(id))
      if (!tenant) return false
      this.loginForm.tenantId = tenant.id
      this.loginForm.tenantName = tenant.name
      setTenantId(tenant.id)
      return true
    },
    validateTenant() {
      if (!this.tenantEnable || this.selectTenant(this.loginForm.tenantId)) return true
      this.$message.warning('请选择租户')
      return false
    }
  }
}
