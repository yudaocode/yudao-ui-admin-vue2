<template>
  <div class="ai-home-agent-list">
    <div class="ai-home-agent-list__title">
      从 Agent 新建
      <el-link
        type="primary"
        :underline="false"
        @click="$emit('new')"
      >新建会话</el-link>
    </div>
    <div v-loading="loading">
      <div
        v-for="(agent, index) in agents"
        :key="agent.id"
        class="ai-home-agent"
        @click="$emit('open-agent', agent.id)"
      >
        <el-avatar
          :size="36"
          :src="agent.avatar || undefined"
        >{{ (agent.name || '?').charAt(0) }}</el-avatar>
        <div class="ai-home-agent__body">
          <div>{{ agent.name }}</div>
          <small>
            {{ index === 0 && lastSession ? '上次使用' : agent.description || '选择后开始新会话' }}
          </small>
        </div>
        <el-button
          size="mini"
          type="primary"
          plain
          @click.stop="$emit('open-agent', agent.id)"
        >
          新建
        </el-button>
      </div>
      <el-empty
        v-if="!loading && !agents.length"
        description="暂无可用的 Agent"
      />
    </div>
  </div>
</template>
<script>
export default {
  name: 'AiHomeAgentList',
  props: {
    agents: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    lastSession: { type: Object, default: null }
  }
}
</script>
<style scoped>
.ai-home-agent-list {
  padding: 16px;
}
.ai-home-agent-list__title {
  font-weight: 600;
  margin-bottom: 12px;
  display: flex;
  justify-content: space-between;
}
.ai-home-agent {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  margin-bottom: 8px;
  cursor: pointer;
}
.ai-home-agent__body {
  flex: 1;
  min-width: 0;
}
.ai-home-agent__body small {
  color: #909399;
}
</style>
