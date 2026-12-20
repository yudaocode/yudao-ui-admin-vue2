<template>
  <el-dialog
    title="请求日志详情"
    :visible.sync="visible"
    width="860px"
  >
    <el-descriptions
      v-loading="loading"
      :column="2"
      border
    >
      <el-descriptions-item label="日志编号">{{ detail.id }}</el-descriptions-item>
      <el-descriptions-item label="状态">
        <dict-tag
          type="ai_request_log_status"
          :value="detail.status"
        />
      </el-descriptions-item>
      <el-descriptions-item
        label="请求编号"
        :span="2"
      >{{ detail.requestId || '-' }}</el-descriptions-item>
      <el-descriptions-item label="业务类型">
        <dict-tag
          type="ai_request_log_biz_type"
          :value="detail.bizType"
        />
      </el-descriptions-item>
      <el-descriptions-item label="业务编号">{{ detail.bizId || '-' }}</el-descriptions-item>
      <el-descriptions-item label="Agent 编号">{{ detail.agentId || '-' }}</el-descriptions-item>
      <el-descriptions-item label="会话编号">{{ detail.sessionId || '-' }}</el-descriptions-item>
      <el-descriptions-item label="模型平台">
        <dict-tag
          type="ai_platform"
          :value="detail.platform"
        />
      </el-descriptions-item>
      <el-descriptions-item label="模型编号">{{ detail.modelId || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="模型标识"
        :span="2"
      >{{ detail.model || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="请求耗时"
        :span="2"
      >{{ detail.duration || 0 }} ms</el-descriptions-item>
      <el-descriptions-item
        v-if="detail.errorMessage"
        label="错误信息"
        :span="2"
      >
        <span class="error-text">{{ detail.errorMessage }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="输入 Token">{{ detail.inputTokens ?? '-' }}</el-descriptions-item>
      <el-descriptions-item label="输出 Token">{{ detail.outputTokens ?? '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="合计 Token"
        :span="2"
      >
        {{ detail.totalTokens ?? '-' }}
      </el-descriptions-item>
      <el-descriptions-item
        label="创建时间"
        :span="2"
      >
        {{ parseTime(detail.createTime) || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="用户编号">{{ detail.userId || '-' }}</el-descriptions-item>
      <el-descriptions-item label="结束时间">{{ parseTime(detail.endTime) || '-' }}</el-descriptions-item>
    </el-descriptions>
    <div slot="footer"><el-button @click="visible = false">关闭</el-button></div>
  </el-dialog>
</template>
<script>
import { RequestLogApi } from '@/api/ai/request-log'
export default {
  name: 'AiRequestLogDetail',
  data() {
    return { visible: false, loading: false, detail: {}}
  },
  methods: {
    open(id) {
      this.detail = {}
      this.visible = true
      this.loading = true
      return RequestLogApi.getRequestLog(id)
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
<style scoped>
.error-text {
  color: #f56c6c;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
