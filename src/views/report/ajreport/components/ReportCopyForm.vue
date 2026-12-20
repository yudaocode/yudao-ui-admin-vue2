<template>
  <el-dialog
    title="复制报表"
    :visible.sync="visible"
    width="520px"
  >
    <el-form
      :model="form"
      label-width="100px"
    >
      <el-form-item label="报表名称"><el-input v-model="form.name" /></el-form-item>
      <el-form-item label="报表编码"><el-input v-model="form.code" /></el-form-item>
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
export default {
  name: 'ReportCopyForm',
  props: { copy: { type: Function, required: true }},
  data() {
    return { visible: false, loading: false, form: { id: undefined, name: '', code: '' }}
  },
  methods: {
    open(data) {
      this.form = { id: data.id, name: (data.name || '') + '副本', code: (data.code || '') + '_copy' }
      this.visible = true
    },
    async submit() {
      if (this.loading) return
      if (!this.form.name.trim() || !this.form.code.trim()) return this.$message.warning('请输入名称和编码')
      this.loading = true
      try {
        await this.copy({ ...this.form })
        this.$message.success('复制成功')
        this.$emit('success', this.form)
        this.visible = false
      } catch (error) {
        if (error.message) this.$message.error(error.message)
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
