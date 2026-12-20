<template>
  <el-dialog
    :visible.sync="visible"
    :title="title"
    custom-class="ureport-frame"
    fullscreen
    append-to-body
    :before-close="beforeClose"
  >
    <iframe
      v-if="src"
      :src="src"
      :title="title"
      allowfullscreen
      referrerpolicy="no-referrer"
    />
  </el-dialog>
</template>
<script>
import { getRefreshToken, getTenantId } from '@/utils/auth'
import { getBackendBaseUrl } from '@/utils/backendUrl'

export default {
  name: 'UReportFrame',
  data() {
    return { visible: false, title: '', src: '', design: false }
  },
  methods: {
    open(path, name) {
      this.design = path === 'designer'
      this.title = name ? (this.design ? '设计：' : '预览：') + name : '新建报表'
      // UReport2 页面会将令牌和登录租户透传给后续请求，iframe 内无法刷新访问令牌
      const params = new URLSearchParams({ token: getRefreshToken() || '' })
      const tenantId = getTenantId()
      if (tenantId) params.set('tenantId', tenantId)
      let url = getBackendBaseUrl() + '/ureport/' + path + '?' + params.toString()
      if (name) {
        // 存储前缀不编码。设计器会解码两次，预览页还会经过一次 Servlet 参数解码
        const file = encodeURIComponent(encodeURIComponent(name))
        url += '&_u=db:' + (this.design ? file : encodeURIComponent(file))
      }
      this.src = url
      this.visible = true
    },
    async beforeClose(done) {
      if (
        this.design &&
        !(await this.$modal.confirm('关闭后，设计器中未保存的内容将丢失，是否确认关闭？').catch(() => false))
      ) {
        return
      }
      done()
      this.src = ''
      if (this.design) this.$emit('success')
    }
  }
}
</script>
<style>
.el-dialog.ureport-frame {
  max-height: 100%;
  max-width: 100%;
}
.ureport-frame .el-dialog__body {
  flex: 1;
  min-height: 0;
  max-height: none;
  padding: 0;
}
.ureport-frame iframe {
  display: block;
  border: 0;
  width: 100%;
  height: 100%;
}
</style>
