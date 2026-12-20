<template>
  <el-card v-loading="busy">
    <el-button @click="generate(false)">重新生成</el-button>
    <el-button @click="generate(true)">打磨剧本</el-button>
    <el-button @click="history">版本记录</el-button>
    <el-dialog
      title="剧本记录"
      :visible.sync="visible"
      append-to-body
    >
      <el-collapse>
        <el-collapse-item
          v-for="item in versions"
          :key="item.id"
          :title="item.title || String(item.id)"
        >
          <pre style="white-space: pre-wrap">{{ item.content }}</pre>
        </el-collapse-item>
      </el-collapse>
    </el-dialog>
    <el-form
      :model="formData"
      label-width="90px"
    >
      <el-form-item label="剧名"><el-input v-model="formData.title" /></el-form-item>
      <el-form-item label="剧情大纲">
        <el-input
          v-model="formData.outline"
          type="textarea"
          :rows="4"
        />
      </el-form-item>
      <el-form-item label="剧本正文">
        <el-input
          v-model="formData.content"
          type="textarea"
          :rows="16"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :loading="saving"
          @click="$emit('save', formData)"
        >保存剧本</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>
<script>
import * as api from '@/api/ai/creation/drama/script'
export default {
  name: 'AiDramaScriptStep',
  props: {
    projectId: { type: [Number, String], required: true },
    saving: Boolean,
    script: { type: Object, default: () => ({}) }
  },
  data() {
    return { busy: false, visible: false, versions: [], formData: { title: '', outline: '', content: '' }}
  },
  created() {
    this.formData = Object.assign(this.formData, this.script)
  },
  methods: {
    async history() {
      this.versions = (await api.getScriptList(this.projectId)).data
      this.visible = true
    },
    async generate(polish) {
      const reply = polish
        ? await this.$prompt('请输入修改意见，新版本将替换未保存的内容', '打磨剧本').catch(() => null)
        : await this.$confirm('确认生成新版本？未保存的修改将丢失。').catch(() => null)
      if (!reply) return
      this.busy = true
      try {
        await (polish ? api.polish : api.generate)({ projectId: this.projectId, note: reply.value })
        this.$emit('refresh')
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
