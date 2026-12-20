<template>
  <div
    v-loading="busy"
    class="app-container"
  >
    <el-form label-width="100px">
      <el-form-item label="Agent">
        <el-select
          v-model="agentId"
          filterable
          :disabled="busy"
          @change="load"
        >
          <el-option
            v-for="agent in agents"
            :key="agent.id"
            :label="agent.name"
            :value="agent.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        v-if="agentId"
        label="长期记忆"
      >
        <el-input
          v-model="content"
          type="textarea"
          :rows="16"
          placeholder="暂无记忆"
        />
      </el-form-item>
      <el-form-item v-if="agentId">
        <el-button
          type="primary"
          :disabled="!content.trim()"
          @click="save"
        >保存</el-button>
        <el-button
          type="danger"
          plain
          @click="clear"
        >清空记忆</el-button>
      </el-form-item>
    </el-form>
    <el-empty
      v-if="!agents.length && !busy"
      description="暂无启用长期记忆的 Agent"
    />
  </div>
</template>
<script>
import { AgentApi } from '@/api/ai/agent'
import { MemoryApi } from '@/api/ai/memory'
export default {
  name: 'AiMemoryMy',
  data() {
    return { agents: [], agentId: undefined, content: '', busy: false }
  },
  async created() {
    this.busy = true
    try {
      this.agents = ((await AgentApi.getAgentSimpleList()).data || []).filter((agent) => agent.memoryEnabled)
      if (this.agents.length) {
        this.agentId = this.agents[0].id
        await this.load()
      }
    } finally {
      this.busy = false
    }
  },
  methods: {
    async load() {
      this.content = ''
      this.busy = true
      try {
        this.content = (await MemoryApi.getMemoryMy(this.agentId)).data?.content || ''
      } finally {
        this.busy = false
      }
    },
    async save() {
      this.busy = true
      try {
        await MemoryApi.updateMemoryMy({ agentId: this.agentId, content: this.content })
        this.$modal.msgSuccess('保存成功')
      } finally {
        this.busy = false
      }
    },
    async clear() {
      if (!(await this.$modal.confirm('清空后已有对话不会再次归档，确认清空吗？').catch(() => false))) return
      this.busy = true
      try {
        await MemoryApi.clearMemoryMy(this.agentId)
        this.content = ''
        this.$modal.msgSuccess('已清空')
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
