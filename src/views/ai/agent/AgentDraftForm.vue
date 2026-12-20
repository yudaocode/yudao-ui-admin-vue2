<template>
  <el-dialog
    title="智能创建 Agent"
    :visible.sync="visible"
    width="560px"
    @close="cancel"
  >
    <el-form
      ref="form"
      :model="formData"
      :rules="rules"
      label-width="90px"
    >
      <el-form-item
        label="描述"
        prop="description"
      >
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="5"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        :loading="loading"
        @click="submit"
      >生成草稿</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { AgentApi } from '@/api/ai/agent'
export default {
  name: 'AiAgentDraftForm',
  data() {
    return {
      visible: false,
      loading: false,
      formData: { description: '' },
      rules: { description: [{ required: true, message: '描述不能为空', trigger: 'blur' }] }
    }
  },
  beforeDestroy() {
    this.cancel()
  },
  methods: {
    open() {
      this.formData.description = ''
      this.visible = true
    },
    cancel() {
      this.controller?.abort()
      this.loading = false
    },
    async submit() {
      if (this.loading || !(await this.$refs.form.validate().catch(() => false))) return
      const controller = new AbortController()
      this.controller = controller
      this.loading = true
      try {
        const { data } = await AgentApi.generateAgentDraft(
          { description: this.formData.description.trim() },
          controller.signal
        )
        if (controller.signal.aborted) return
        this.visible = false
        this.$emit('success', data)
      } catch {
        // 请求错误由拦截器提示
      } finally {
        if (!controller.signal.aborted) this.loading = false
      }
    }
  }
}
</script>
