<template>
  <el-dialog
    title="图片详情"
    :visible.sync="visible"
    width="720px"
  >
    <el-descriptions
      v-loading="loading"
      :column="2"
      border
    >
      <el-descriptions-item label="编号">{{ image.id || '-' }}</el-descriptions-item>
      <el-descriptions-item label="模型">{{ image.model || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="提示词"
        :span="2"
      >{{ image.prompt || '-' }}</el-descriptions-item>
      <el-descriptions-item label="状态">
        {{ image.status === undefined ? '-' : image.status }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">{{ image.createTime || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="图片"
        :span="2"
      >
        <el-image
          v-if="image.picUrl"
          :src="image.picUrl"
          :preview-src-list="[image.picUrl]"
          fit="contain"
          style="max-width: 360px; max-height: 240px"
        />
        <span v-else>-</span>
      </el-descriptions-item>
    </el-descriptions>
    <span slot="footer"><el-button @click="visible = false">关闭</el-button></span>
  </el-dialog>
</template>
<script>
export default {
  name: 'AiImageDetail',
  props: { loading: { type: Boolean, default: false }, value: { type: Object, default: () => ({}) }},
  data() {
    return { visible: false, image: {}}
  },
  watch: {
    value: {
      deep: true,
      handler(value) {
        this.image = value || {}
      }
    }
  },
  methods: {
    open(image) {
      this.image = image || {}
      this.visible = true
    }
  }
}
</script>
