<template>
  <div v-loading="loading">
    <el-empty
      v-if="!loading && !list.length"
      description="暂无作品"
    />
    <div
      v-else
      class="video-list"
    >
      <div
        v-for="item in list"
        :key="item.id"
        class="video-card"
      >
        <video
          v-if="item.videoUrl"
          :src="item.videoUrl"
          :poster="item.coverUrl"
          controls
          preload="metadata"
        />
        <div class="info">
          {{ item.prompt || '（无提示词）' }}
          <el-button
            v-if="!square"
            type="text"
            @click="$emit('delete', item)"
          >删除</el-button>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
export default {
  name: 'AiVideoList',
  props: {
    list: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    square: { type: Boolean, default: false }
  }
}
</script>
<style scoped>
.video-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px;
}
.video-card {
  border: 1px solid #ebeef5;
}
.video-card video {
  width: 100%;
  height: 160px;
}
.info {
  padding: 10px;
}
</style>
