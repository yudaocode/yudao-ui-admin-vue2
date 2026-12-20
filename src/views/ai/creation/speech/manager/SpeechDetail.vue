<template>
  <el-dialog
    title="语音详情"
    :visible.sync="visible"
    width="680px"
  >
    <el-descriptions
      :column="2"
      border
    >
      <el-descriptions-item label="编号">{{ speech.id || '-' }}</el-descriptions-item>
      <el-descriptions-item label="模型">{{ speech.model || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="文本"
        :span="2"
      >
        {{ speech.text || speech.prompt || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="状态">
        {{ speech.status === undefined ? '-' : speech.status }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">{{ speech.createTime || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="音频"
        :span="2"
      >
        <audio
          v-if="speech.audioUrl"
          :src="speech.audioUrl"
          controls
          style="width: 100%"
        />
        <span v-else>-</span>
      </el-descriptions-item>
    </el-descriptions>
    <span slot="footer"><el-button @click="visible = false">关闭</el-button></span>
  </el-dialog>
</template>
<script>
export default {
  name: 'AiSpeechDetail',
  props: { value: { type: Object, default: () => ({}) }},
  data() {
    return { visible: false, speech: {}}
  },
  methods: {
    open(speech) {
      this.speech = speech || {}
      this.visible = true
    }
  }
}
</script>
