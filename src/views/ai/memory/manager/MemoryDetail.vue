<template>
  <el-dialog
    title="长期记忆详情"
    :visible.sync="visible"
    width="800px"
  >
    <el-descriptions
      v-if="memory"
      :column="2"
      border
    >
      <el-descriptions-item label="Agent">{{ memory.agentName || memory.agentId }}</el-descriptions-item>
      <el-descriptions-item label="用户">{{ memory.userNickname || memory.userId }}</el-descriptions-item>
      <el-descriptions-item label="已归档消息编号">{{ memory.lastMessageId || '-' }}</el-descriptions-item>
      <el-descriptions-item label="更新时间">{{ parseTime(memory.updateTime) || '-' }}</el-descriptions-item>
    </el-descriptions>
    <el-divider content-position="left">记忆内容</el-divider>
    <pre
      v-if="memory && memory.content"
      class="memory-content"
    >{{ memory.content }}</pre>
    <el-empty
      v-else
      description="暂无记忆内容"
      :image-size="60"
    />
  </el-dialog>
</template>
<script>
export default {
  name: 'AiMemoryDetail',
  data() {
    return { visible: false, memory: null }
  },
  methods: {
    open(row) {
      this.memory = row
      this.visible = true
    }
  }
}
</script>
<style scoped>
.memory-content {
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 420px;
  overflow: auto;
}
</style>
