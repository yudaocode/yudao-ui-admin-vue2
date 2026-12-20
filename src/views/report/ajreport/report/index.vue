<template>
  <div
    v-loading="loading"
    class="app-container"
  >
    <el-empty
      v-if="error"
      :description="error"
    />
    <component
      :is="viewer"
      v-if="viewer"
      :key="report.code"
      :report-code="report.code"
      :report-type="report.type"
    />
  </div>
</template>
<script>
import { getReportByCode } from '@/api/report/ajreport/report'
export default {
  name: 'ReportAjReport',
  components: {
    DashboardViewer: (resolve) => require(['../dashboard/viewer/index'], resolve),
    DocumentViewer: (resolve) => require(['../document/viewer/index'], resolve)
  },
  data() {
    return { loading: false, error: '', report: {}}
  },
  computed: {
    code() {
      return String(
        this.$route.query.reportCode || this.$route.params.code || this.$route.query.code || this.$route.meta.reportCode || ''
      ).trim()
    },
    viewer() {
      return {
        screen: 'DashboardViewer',
        word: 'DocumentViewer',
        excel: 'DocumentViewer',
        pdf: 'DocumentViewer'
      }[this.report.type]
    }
  },
  watch: {
    code: {
      immediate: true,
      async handler(code) {
        this.report = {}
        this.error = ''
        this.loading = !!code
        if (!code) {
          this.error = '缺少报表编码'
          return
        }
        try {
          const { data } = await getReportByCode(code, true)
          if (code !== this.code) return
          this.report = data || {}
          if (!this.viewer) this.error = '报表不存在或不支持查看'
        } catch (e) {
          if (code === this.code) this.error = '报表不存在或没有查看权限'
        } finally {
          if (code === this.code) this.loading = false
        }
      }
    }
  }
}
</script>
