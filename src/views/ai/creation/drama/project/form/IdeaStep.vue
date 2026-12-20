<template>
  <el-card>
    <el-form
      ref="form"
      :model="formData"
      :rules="rules"
      :disabled="busy"
      label-width="90px"
    >
      <el-form-item
        label="项目名称"
        prop="name"
      >
        <el-input
          v-model="formData.name"
          maxlength="64"
        />
      </el-form-item>
      <el-form-item
        label="故事想法"
        prop="idea"
      >
        <el-input
          v-model="formData.idea"
          type="textarea"
          :rows="8"
          maxlength="5000"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          @click="submit"
        >保存想法</el-button>
        <el-button
          v-if="!formData.id"
          @click="generate"
        >生成初版剧本</el-button>
      </el-form-item>
    </el-form>
    <el-button
      v-if="ctrl"
      type="danger"
      @click="ctrl.abort()"
    >停止生成</el-button>
    <pre
      v-if="preview"
      style="white-space: pre-wrap"
    >{{ preview }}</pre>
  </el-card>
</template>
<script>
import { generateStream } from '@/api/ai/creation/stream'
import { DramaProjectApi } from '@/api/ai/creation/drama/project'
export default {
  name: 'AiDramaIdeaStep',
  props: { project: { type: Object, default: () => ({}) }},
  data() {
    return {
      busy: false,
      ctrl: null,
      preview: '',
      formData: { name: '', idea: '' },
      rules: {
        name: [{ required: true, message: '项目名称不能为空', trigger: 'blur' }],
        idea: [{ required: true, message: '故事想法不能为空', trigger: 'blur' }]
      }
    }
  },
  created() {
    this.formData = Object.assign(this.formData, this.project)
  },
  deactivated() {
    if (this.ctrl) this.ctrl.abort()
  },
  beforeDestroy() {
    if (this.ctrl) this.ctrl.abort()
  },
  methods: {
    async generate() {
      if (!this.formData.idea.trim() || this.busy) return this.$message.warning('请输入故事想法')
      this.busy = true
      this.preview = ''
      this.ctrl = new AbortController()
      let projectId
      try {
        await generateStream('drama/script/create-stream', {
          data: this.formData,
          ctrl: this.ctrl,
          onMessage: ({ data }) => {
            if (!data) return
            const packet = JSON.parse(data)
            if (packet.code !== 0) throw new Error(packet.msg || '生成失败')
            if (packet.data?.projectId) projectId = packet.data.projectId
            this.preview += packet.data?.content || ''
          }
        })
        if (this.ctrl.signal.aborted) return
        if (!projectId) throw new Error('未收到项目编号，请查看项目列表')
        this.$emit('generated', projectId)
      } catch (e) {
        this.$message.error(e.message)
      } finally {
        this.busy = false
        this.ctrl = null
      }
    },

    submit() {
      if (this.busy) return
      this.$refs.form.validate((valid) => {
        if (!valid) return
        const action = this.formData.id
          ? DramaProjectApi.updateProjectMy(this.formData)
          : DramaProjectApi.createProject(this.formData)
        this.busy = true
        action
          .then(({ data }) => {
            const id = this.formData.id || data
            if (!id) return this.$message.error('未取得项目编号')
            this.$message.success('保存成功')
            this.$emit('success', { ...this.formData, id })
          })
          .finally(() => {
            this.busy = false
          })
      })
    }
  }
}
</script>
