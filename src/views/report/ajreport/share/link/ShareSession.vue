<template>
  <main
    v-loading="loading"
    class="share-page"
  >
    <component
      :is="viewer"
      v-if="accessToken"
      :key="code"
      :share="access"
      :report-type="info.reportType"
    />
    <el-card
      v-else-if="!loading"
      class="share-panel"
    >
      <h2>{{ info.reportName || '报表分享' }}</h2>
      <el-alert
        v-if="error"
        type="warning"
        :title="error"
        :closable="false"
      />
      <el-form
        v-if="info.reportType"
        @submit.native.prevent="verify"
      >
        <el-form-item
          v-if="info.passwordRequired"
          label="分享码"
        >
          <el-input
            v-model.trim="password"
            show-password
            autocomplete="off"
            maxlength="10"
          />
        </el-form-item>
        <el-button
          type="primary"
          native-type="submit"
          :loading="verifying"
        >访问报表</el-button>
      </el-form>
      <el-button
        v-else
        @click="load"
      >重试</el-button>
    </el-card>
  </main>
</template>
<script>
import { shareRequest } from '@/api/report/ajreport/share/access'
export default {
  name: 'ReportAjShareSession',
  components: {
    DashboardViewer: (resolve) => require(['../../dashboard/viewer/index'], resolve),
    DocumentViewer: (resolve) => require(['../../document/viewer/index'], resolve),
    PrintViewer: (resolve) => require(['../../print/viewer/index'], resolve)
  },
  data() {
    return { loading: false, verifying: false, error: '', password: '', accessToken: '', info: {}}
  },
  computed: {
    code() {
      return this.$route.params.shareCode
    },
    viewer() {
      return {
        screen: 'DashboardViewer',
        print: 'PrintViewer',
        excel: 'DocumentViewer',
        word: 'DocumentViewer',
        pdf: 'DocumentViewer'
      }[this.info.reportType]
    }
  },
  created() {
    this.load()
  },
  beforeDestroy() {
    clearTimeout(this.retryTimer)
    this.endRetry?.()
    clearTimeout(this.timer)
  },
  methods: {
    async load() {
      clearTimeout(this.retryTimer)
      this.endRetry?.()
      this.endRetry = null
      this.renewal = null
      this.verifying = false
      this.loading = false
      this.retryCount = 0
      clearTimeout(this.timer)
      const code = this.code
      this.info = {}
      this.password = ''
      this.accessToken = ''
      this.error = ''
      if (!code) return
      this.loading = true
      try {
        const { data } = await shareRequest('get', null, null, { code })
        if (this._isDestroyed || this.code !== code) return
        this.info = data
        if (!this.viewer) {
          this.info = {}
          throw new Error('不支持的报表类型')
        }
        let stored
        try {
          stored = JSON.parse(sessionStorage.getItem('ajreport:share-access:' + code))
        } catch {
          stored = null
        }
        if (stored && stored.expiresAt > Date.now() + 5000 && stored.accessToken) {
          const path = { screen: 'dashboard', print: 'print' }[data.reportType] || 'document'
          const valid = await shareRequest(path, stored.accessToken)
            .then(() => true)
            .catch(() => false)
          if (this._isDestroyed || this.code !== code) return
          if (valid) this.activate(stored.accessToken, stored.expiresAt)
          else {
            this.reset('')
            if (!this.info.passwordRequired) await this.verify()
          }
        } else if (!this.info.passwordRequired) {
          await this.verify()
        }
      } catch (e) {
        if (this.code === code) this.error = e.message
      } finally {
        if (this.code === code) this.loading = false
      }
    },
    verify() {
      if (!this.renewal) {
        const renewal = this.verifyAccess().finally(() => {
          if (this.renewal === renewal) this.renewal = null
        })
        this.renewal = renewal
      }
      return this.renewal
    },
    async verifyAccess() {
      if (this.info.passwordRequired && !this.password.trim()) return this.$message.warning('请输入分享码')
      const code = this.code
      this.verifying = true
      this.error = ''
      try {
        const { data } = await shareRequest('verify', null, { code, password: this.password })
        if (this._isDestroyed || code !== this.code) return
        if (!data.accessToken || !(data.expiresIn > 0)) throw new Error('分享令牌无效')
        this.activate(data.accessToken, Date.now() + data.expiresIn * 1000)
      } catch (e) {
        if (code !== this.code || this._isDestroyed) return
        if (
          this.accessToken &&
          this.expiresAt > Date.now() &&
          this.retryCount < 3 &&
          ((e.isAxiosError && !e.response) || e.response?.status >= 500)
        ) {
          clearTimeout(this.timer)
          this.retryCount++
          const remaining = this.expiresAt - Date.now()
          // 共用续期请求的调用方等待重试结束，再以新令牌重放原请求
          await new Promise((resolve) => {
            this.retryTimer = setTimeout(resolve, Math.min(5000, remaining))
            this.endRetry = resolve
          })
          if (this._isDestroyed || code !== this.code) return
          this.endRetry = null
          if (Date.now() >= this.expiresAt) return this.reset(e.message)
          return this.verifyAccess()
        } else this.reset(e.message)
      } finally {
        if (this.code === code) this.verifying = false
      }
    },
    activate(token, expiresAt) {
      if (this._isDestroyed) return
      clearTimeout(this.timer)
      this.retryCount = 0
      this.expiresAt = expiresAt
      this.accessToken = token
      try {
        sessionStorage.setItem(
          'ajreport:share-access:' + this.code,
          JSON.stringify({ accessToken: token, expiresAt })
        )
      } catch {
        /* 禁用存储时，仅在当前页使用 */
      }
      const remaining = expiresAt - Date.now()
      const renew = !this.info.passwordRequired || this.password
      if (remaining > 2147483647) {
        this.timer = setTimeout(() => this.activate(token, expiresAt), 2147483647)
        return
      }
      this.timer = setTimeout(
        () => (renew ? this.verify() : this.reset('访问时间已到，请重新输入分享码')),
        renew ? remaining - Math.min(30000, remaining / 4) : remaining
      )
    },
    reset(message) {
      if (this._isDestroyed) return
      clearTimeout(this.timer)
      this.accessToken = ''
      this.error = message
      try {
        sessionStorage.removeItem('ajreport:share-access:' + this.code)
      } catch {
        /* 存储不可用 */
      }
    },
    async access(path, data) {
      const code = this.code
      const token = this.accessToken
      if (!token) throw new Error('请重新访问分享链接')
      try {
        return await shareRequest(path, token, data)
      } catch (e) {
        if (
          !this._isDestroyed &&
          code === this.code &&
          (['401', '1003002191'].includes(String(e.code)) || e.response?.status === 401)
        ) {
          if (token === this.accessToken && (!this.info.passwordRequired || this.password)) {
            await this.verify()
            if (!this.accessToken) throw e
          }
          if (this._isDestroyed || code !== this.code) throw e
          if (this.accessToken && this.accessToken !== token) {
            const fresh = this.accessToken
            try {
              return await shareRequest(path, fresh, data)
            } catch (retryError) {
              if (
                !this._isDestroyed &&
                fresh === this.accessToken &&
                code === this.code &&
                (['401', '1003002191'].includes(String(retryError.code)) ||
                  retryError.response?.status === 401)
              ) {
                this.reset('访问已失效，请重新验证')
              }
              throw retryError
            }
          }
          this.reset('访问已失效，请重新验证')
        }
        throw e
      }
    }
  }
}
</script>
<style scoped>
.share-page {
  min-height: 100vh;
  background: #f5f7fa;
  overflow: auto;
}
.share-panel {
  max-width: 440px;
  margin: 15vh auto;
  padding: 16px;
}
</style>
