<template>
  <el-card
    shadow="hover"
    class="ai-market-card"
    :body-style="{ padding: '16px' }"
  >
    <div class="ai-market-card__head">
      <el-avatar
        :size="40"
        shape="square"
        :src="avatar || undefined"
      >
        {{ title ? title.charAt(0) : '?' }}
      </el-avatar>
      <div
        class="ai-market-card__title"
        :title="title"
      >{{ title }}</div>
    </div>
    <div
      class="ai-market-card__desc"
      :title="description"
    >{{ description || '暂无描述' }}</div>
    <div class="ai-market-card__actions"><slot name="actions" /></div>
  </el-card>
</template>
<script>
export default {
  name: 'AiMarketCard',
  props: {
    title: { type: String, default: '' },
    description: { type: String, default: '' },
    icon: { type: String, default: '' },
    avatar: { type: String, default: '' }
  }
}
</script>
<style scoped>
.ai-market-card {
  height: 100%;
}
.ai-market-card__head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ai-market-card__title {
  font-size: 15px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ai-market-card__desc {
  height: 40px;
  margin-top: 12px;
  line-height: 20px;
  overflow: hidden;
  color: #606266;
}
.ai-market-card__actions {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #ebeef5;
  text-align: right;
}
</style>
