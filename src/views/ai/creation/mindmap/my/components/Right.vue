<template>
  <el-card
    class="mindmap-right"
    shadow="never"
  >
    <div slot="header">思维导图预览</div>
    <div
      v-if="isGenerating"
      class="preview"
    >{{ streamContent }}</div>
    <div
      v-else
      class="preview"
    >{{ content || '暂无导图' }}</div>
  </el-card>
</template>
<script>
export default {
  name: 'AiMindmapRight',
  props: {
    content: { type: String, default: '' },
    streamContent: { type: String, default: '' },
    isGenerating: { type: Boolean, default: false }
  }
}
</script>
<style scoped>
.preview {
  white-space: pre-wrap;
  min-height: 300px;
  padding: 16px;
  color: #606266;
}
</style>
