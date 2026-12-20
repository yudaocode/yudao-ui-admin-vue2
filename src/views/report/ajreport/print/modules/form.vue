<template>
  <el-dialog
    :title="title"
    :visible.sync="visible"
    width="620px"
    @close="close"
  >
    <el-form
      ref="form"
      :model="form"
      :rules="rules"
      label-width="110px"
    >
      <el-form-item
        label="模板编码"
        prop="code"
      >
        <el-input
          v-model="form.code"
          :disabled="!!form.id"
        />
      </el-form-item>
      <el-form-item
        label="模板名称"
        prop="name"
      ><el-input v-model="form.name" /></el-form-item>
      <el-form-item
        label="备注"
        prop="remark"
      ><el-input v-model="form.remark" /></el-form-item>
    </el-form>
    <div slot="footer">
      <el-button @click="close">取消</el-button>
      <el-button
        type="primary"
        :loading="loading"
        @click="submit"
      >保存</el-button>
    </div>
  </el-dialog>
</template>
<script>
import * as Api from '@/api/report/ajreport/print'
export default {
  name: 'ReportPrintForm',
  data() {
    return {
      visible: false,
      loading: false,
      title: '',
      form: { id: undefined, code: '', name: '', remark: '', content: undefined, version: undefined },
      rules: {
        code: [{ required: true, message: '模板编码不能为空', trigger: 'blur' }],
        name: [{ required: true, message: '模板名称不能为空', trigger: 'blur' }]
      }
    }
  },
  methods: {
    async open(type, id) {
      this.title = type === 'create' ? '新增打印模板' : '编辑打印模板'
      this.form = { id: undefined, code: '', name: '', remark: '', content: undefined, version: undefined }
      if (id) {
        const detail = await Api.getPrint(id).catch(() => null)
        if (!detail) return
        const { data } = detail
        if (!data || data.version == null) return this.$message.error('未获取到模板版本')
        this.form = data
      } else {
        const paper = { width: 210, height: 297 }
        this.form.content = JSON.stringify({
          paper,
          template: {
            panels: [
              {
                ...paper,
                index: 0,
                name: 1,
                paperHeader: 0,
                paperFooter: 842,
                paperNumberDisabled: false,
                printElements: []
              }
            ]
          }
        })
      }
      this.visible = true
      this.$nextTick(() => this.$refs.form.clearValidate())
    },
    close() {
      this.visible = false
    },
    submit() {
      this.$refs.form.validate((valid) => {
        if (!valid) return
        this.loading = true
        const data = this.form.id
          ? {
            id: this.form.id,
            code: this.form.code,
            name: this.form.name,
            remark: this.form.remark,
            version: this.form.version
          }
          : this.form
        const action = this.form.id ? Api.updatePrint(data) : Api.createPrint(data)
        action
          .then(() => {
            this.$modal.msgSuccess('保存成功')
            this.$emit('success')
            this.close()
          })
          .catch(() => {})
          .finally(() => {
            this.loading = false
          })
      })
    }
  }
}
</script>
