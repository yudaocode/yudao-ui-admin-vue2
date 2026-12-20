<template>
  <el-dialog
    :title="detail.name || '短剧详情'"
    :visible.sync="visible"
    width="760px"
    @close="pauseMedia"
  >
    <div v-loading="loading">
      <video
        v-if="visible && detail.composeFileUrl"
        :src="detail.composeFileUrl"
        controls
        style="width: 100%; max-height: 420px"
      />
      <el-descriptions
        v-if="detail.id"
        :column="2"
        border
      >
        <el-descriptions-item label="作者">{{ detail.userNickname || '-' }}</el-descriptions-item>
        <el-descriptions-item label="画风">{{ detail.style || '-' }}</el-descriptions-item>
        <el-descriptions-item
          label="剧情大纲"
          :span="2"
        >{{ detail.outline || '-' }}</el-descriptions-item>
      </el-descriptions>
    </div>
    <span slot="footer"><el-button @click="visible = false">关闭</el-button></span>
  </el-dialog>
</template>
<script>
import { DramaProjectApi } from '@/api/ai/creation/drama/project'
export default {
  name: 'AiDramaPublicDetail',
  data() {
    return { visible: false, loading: false, detail: {}}
  },
  beforeDestroy() {
    this.pauseMedia()
  },
  deactivated() {
    this.pauseMedia()
  },
  methods: {
    pauseMedia() {
      this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
    },
    open(id) {
      this.detail = {}
      this.visible = true
      this.loading = true
      return DramaProjectApi.getProjectMarketDetail(id)
        .then((res) => {
          this.detail = res.data || {}
        })
        .finally(() => {
          this.loading = false
        })
    }
  }
}
</script>
