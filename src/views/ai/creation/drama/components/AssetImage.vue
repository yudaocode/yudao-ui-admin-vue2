<template>
  <el-image
    v-if="url"
    :src="url"
    :preview-src-list="[url]"
    fit="cover"
    :style="{ width: size, height: size }"
  />
  <div
    v-else
    class="asset-placeholder"
    :style="{ width: size, height: size }"
  >
    <span
      v-if="status === 50"
      class="error"
    >生成失败</span>
    <span v-else>{{ [10, 20, 30].includes(status) ? '生成中' : '未出图' }}</span>
  </div>
</template>
<script>
export default {
  name: 'AiDramaAssetImage',
  props: {
    url: { type: String, default: '' },
    status: { type: Number, default: 0 },
    size: { type: String, default: '96px' }
  }
}
</script>
<style scoped>
.asset-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  background: #f5f7fa;
}
.error {
  color: #f56c6c;
}
</style>
