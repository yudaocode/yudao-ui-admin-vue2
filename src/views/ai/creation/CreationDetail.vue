<template>
  <el-dialog
    title="作品详情"
    :visible.sync="visible"
    width="760px"
    append-to-body
    @close="pauseMedia"
  >
    <el-descriptions
      v-if="detail"
      :column="2"
      border
    >
      <el-descriptions-item label="编号">{{ detail.id }}</el-descriptions-item>
      <el-descriptions-item label="名称">
        {{ detail.name || detail.fileName || detail.title || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="模型">{{ detail.model || '-' }}</el-descriptions-item>
      <el-descriptions-item label="状态">{{ statusLabel }}</el-descriptions-item>
      <el-descriptions-item
        label="提示词"
        :span="2"
      >
        {{ detail.prompt || detail.inputText || detail.content || '-' }}
      </el-descriptions-item>
      <el-descriptions-item
        label="创建时间"
        :span="2"
      >
        {{ parseTime(detail.createTime) || '-' }}
      </el-descriptions-item>
    </el-descriptions>
    <div v-if="visible && detail">
      <el-alert
        v-if="detail.errorMessage"
        type="error"
        :title="detail.errorMessage"
        :closable="false"
      />
      <el-image
        v-if="detail.picUrl || detail.imageUrl"
        :src="detail.picUrl || detail.imageUrl"
        :preview-src-list="[detail.picUrl || detail.imageUrl]"
      />
      <video
        v-if="detail.videoUrl"
        :src="detail.videoUrl"
        controls
        style="max-width: 100%"
      />
      <audio
        v-if="detail.audioUrl"
        :src="detail.audioUrl"
        controls
      />
      <pre
        v-if="detail.outline || detail.content"
        class="detail-content"
      >{{
        detail.outline || detail.content
      }}</pre>
      <div
        v-for="(slide, i) in detail.slides"
        :key="i"
      >
        <p>{{ slide.title }}</p>
        <p
          v-for="(point, j) in slide.points"
          :key="j"
        >{{ point }}</p>
        <p v-if="slide.errorMessage">{{ slide.errorMessage }}</p>
        <el-image
          v-if="slide.imageUrl"
          :src="slide.imageUrl"
          :preview-src-list="[slide.imageUrl]"
        />
      </div>
    </div>
    <pre
      v-if="detail && detail.originalText"
      class="detail-content"
    >{{ detail.originalText }}</pre>
    <pre
      v-if="detail && detail.generatedContent"
      class="detail-content"
    >{{ detail.generatedContent }}</pre>
  </el-dialog>
</template>
<script>
export default {
  name: 'AiCreationDetail',
  props: { staged: Boolean },
  data() {
    return { visible: false, detail: null }
  },
  computed: {
    statusLabel() {
      const labels = this.staged
        ? { 10: '待处理', 20: '生成中', 30: '转存中', 40: '已完成', 50: '已失败' }
        : { 10: '进行中', 20: '已完成', 30: '已失败' }
      return labels[this.detail?.status] || '-'
    }
  },
  beforeDestroy() {
    this.pauseMedia()
  },
  deactivated() {
    this.pauseMedia()
    this.visible = false
  },
  methods: {
    pauseMedia() {
      this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
    },
    open(detail) {
      this.detail = detail
      this.visible = true
    }
  }
}
</script>
<style scoped>
.detail-content {
  white-space: pre-wrap;
  word-break: break-word;
  margin-top: 16px;
}
</style>
