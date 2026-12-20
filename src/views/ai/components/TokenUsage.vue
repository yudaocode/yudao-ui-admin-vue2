<template>
  <span
    v-if="!pending"
    class="ai-token-usage"
  >
    输入 {{ format(inputTokens) }} · 输出 {{ format(outputTokens) }} · 合计 {{ format(totalTokens) }} Token
  </span>
</template>
<script>
export default {
  name: 'AiTokenUsage',
  props: {
    inputTokens: { type: Number, default: null },
    outputTokens: { type: Number, default: null },
    totalTokens: { type: Number, default: null },
    pending: { type: Boolean, default: false }
  },
  methods: {
    format(value) {
      return value === null || value === undefined ? '未取得' : Number(value).toLocaleString()
    }
  }
}
</script>
<style scoped>
.ai-token-usage {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
}
</style>
