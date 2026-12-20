<template>
  <div
    v-loading="loading"
    class="statistics"
  >
    <el-card
      v-for="item in cards"
      :key="item.label"
      shadow="never"
    >
      <div class="label">{{ item.label }}</div>
      <div class="value">{{ item.value }}</div>
      <div class="desc">{{ item.desc }}</div>
    </el-card>
  </div>
</template>
<script>
import { RequestLogApi } from '@/api/ai/request-log'
export default {
  name: 'AiRequestLogStatistics',
  data() {
    return { loading: false, statistics: {}}
  },
  computed: {
    cards() {
      const s = this.statistics || {}
      return [
        {
          label: '请求总数',
          value: s.requestCount || 0,
          desc: `成功 ${s.successCount || 0} / 失败 ${s.failCount || 0} / 取消 ${s.cancelCount || 0}`
        },
        { label: '输入 Token 合计', value: s.inputTokens ?? '-', desc: '仅累加已返回输入用量的请求' },
        { label: '输出 Token 合计', value: s.outputTokens ?? '-', desc: '仅累加已返回输出用量的请求' },
        {
          label: '完整用量 Token',
          value: s.totalTokens ?? '-',
          desc: `完整用量 ${s.knownUsageCount || 0} 条，用量未知 ${s.unknownUsageCount || 0} 条`
        }
      ]
    }
  },
  methods: {
    getStatistics(params) {
      this.filters = params
      this.loading = true
      return RequestLogApi.getRequestLogStatistics(params)
        .then((res) => {
          if (this.filters === params) this.statistics = res.data || {}
        })
        .finally(() => {
          if (this.filters === params) this.loading = false
        })
    }
  }
}
</script>
<style scoped>
.statistics {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.statistics .el-card {
  flex: 1 1 220px;
  min-width: 200px;
}
.label,
.desc {
  color: #909399;
  font-size: 13px;
}
.value {
  margin: 6px 0;
  font-size: 20px;
  font-weight: 600;
}
</style>
