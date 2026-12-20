<template>
  <el-dialog
    title="模板打印"
    :visible.sync="visible"
    width="85%"
    append-to-body
    destroy-on-close
  >
    <PrintViewer
      v-if="visible"
      :business="business"
    />
  </el-dialog>
</template>
<script>
export default {
  name: 'BizPrintDialog',
  components: { PrintViewer: (resolve) => require(['../viewer/index.vue'], resolve) },
  data() {
    return { visible: false, business: null }
  },
  methods: {
    open(data, code) {
      const rows = Array.isArray(data) ? data : [data]
      if (!rows.length) return this.$message.warning('没有可打印的数据')
      if (!code) return this.$message.warning('未绑定打印模板')
      this.business = { code, rows: rows.length === 1 ? rows[0] : rows }
      this.visible = true
    }
  }
}
</script>
