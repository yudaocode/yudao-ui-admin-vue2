<template>
  <el-dialog
    title="复制大屏"
    :visible.sync="visible"
    width="520px"
  >
    <el-form
      ref="form"
      :model="form"
      label-width="90px"
    >
      <el-form-item
        label="大屏名称"
        prop="name"
      ><el-input v-model="form.name" /></el-form-item>
      <el-form-item
        label="大屏编码"
        prop="code"
      ><el-input v-model="form.code" /></el-form-item>
    </el-form>
    <div slot="footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        :loading="loading"
        @click="submit"
      >保存</el-button>
    </div>
  </el-dialog>
</template>
<script>
import { copyDashboard } from '@/api/report/ajreport/dashboard'
export default {
  name: 'DashboardCopyForm',
  data() {
    return { visible: false, loading: false, form: { id: undefined, name: '', code: '' }}
  },
  methods: {
    open(row) {
      this.form = { id: row.id, name: (row.name || '') + '副本', code: (row.code || '') + '_copy' }
      this.visible = true
    },
    submit() {
      this.loading = true
      return copyDashboard(this.form)
        .then(() => {
          this.$modal.msgSuccess('复制成功')
          this.visible = false
          this.$emit('success')
        })
        .catch(() => {})
        .finally(() => {
          this.loading = false
        })
    }
  }
}
</script>
