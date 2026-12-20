<template>
  <el-dialog
    title="OCR 详情"
    :visible.sync="visible"
    width="760px"
  >
    <el-descriptions
      :column="2"
      border
    >
      <el-descriptions-item label="编号">{{ ocr.id || '-' }}</el-descriptions-item>
      <el-descriptions-item label="状态">
        {{ ocr.status === undefined ? '-' : ocr.status }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">{{ ocr.createTime || '-' }}</el-descriptions-item>
      <el-descriptions-item label="文件">{{ ocr.fileName || ocr.fileUrl || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="识别结果"
        :span="2"
      >
        <pre class="result">{{ ocr.result || ocr.content || '-' }}</pre>
      </el-descriptions-item>
    </el-descriptions>
    <span slot="footer"><el-button @click="visible = false">关闭</el-button></span>
  </el-dialog>
</template>
<script>
export default {
  name: 'AiOcrDetail',
  props: { value: { type: Object, default: () => ({}) }},
  data() {
    return { visible: false, ocr: {}}
  },
  methods: {
    open(ocr) {
      this.ocr = ocr || {}
      this.visible = true
    }
  }
}
</script>
<style scoped>
.result {
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 300px;
  overflow: auto;
}
</style>
