<template>
  <el-dialog
    title="视频详情"
    :visible.sync="visible"
    width="760px"
  >
    <el-descriptions
      :column="2"
      border
    >
      <el-descriptions-item label="编号">{{ video.id || '-' }}</el-descriptions-item>
      <el-descriptions-item label="模型">{{ video.model || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="提示词"
        :span="2"
      >{{ video.prompt || '-' }}</el-descriptions-item>
      <el-descriptions-item label="状态">
        {{ video.status === undefined ? '-' : video.status }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">{{ video.createTime || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="视频"
        :span="2"
      >
        <video
          v-if="video.videoUrl"
          :src="video.videoUrl"
          controls
          style="max-width: 100%"
        />
        <span v-else>-</span>
      </el-descriptions-item>
    </el-descriptions>
    <span slot="footer"><el-button @click="visible = false">关闭</el-button></span>
  </el-dialog>
</template>
<script>
export default {
  name: 'AiVideoDetailDialog',
  props: { value: { type: Object, default: () => ({}) }},
  data() {
    return { visible: false, video: {}}
  },
  methods: {
    open(video) {
      this.video = video || {}
      this.visible = true
    }
  }
}
</script>
