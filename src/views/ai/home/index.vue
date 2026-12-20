<template>
  <div class="ai-home">
    <el-alert
      title="AI 工作台"
      type="info"
      :closable="false"
      show-icon
    />
    <el-card
      shadow="never"
      class="home-row"
    >
      <div
        slot="header"
        class="panel-title"
      >
        <span>我的用量</span>
        <el-radio-group
          v-model="days"
          size="small"
          :disabled="usageLoading"
          @change="loadUsage"
        >
          <el-radio-button
            v-for="day in [7, 30]"
            :key="day"
            :label="day"
          >近 {{ day }} 天</el-radio-button>
        </el-radio-group>
        <el-button
          v-hasPermi="['ai:usage:query']"
          type="text"
          @click="$router.push({ name: 'AiUsage' })"
        >
          用量分析
        </el-button>
      </div>
      <el-descriptions
        v-if="usage"
        v-loading="usageLoading"
      >
        <el-descriptions-item label="会话">{{ usage.sessionCount || 0 }}</el-descriptions-item>
        <el-descriptions-item label="消息">{{ usage.messageCount || 0 }}</el-descriptions-item>
        <el-descriptions-item label="Token">{{ usage.totalTokens || 0 }}</el-descriptions-item>
      </el-descriptions>
      <el-button
        v-else
        type="text"
        :loading="usageLoading"
        @click="loadUsage"
      >重新加载</el-button>
    </el-card>
    <el-row
      :gutter="16"
      class="home-row"
    >
      <el-col
        :xs="24"
        :lg="12"
      >
        <el-card shadow="never">
          <div
            slot="header"
            class="panel-title"
          >
            <span>最近会话</span>
            <el-button
              type="text"
              @click="openSessionList"
            >全部会话</el-button>
          </div>
          <el-table
            v-loading="sessionLoading"
            :data="recentSessions"
            size="small"
            @row-click="openSession"
          >
            <el-table-column
              prop="title"
              label="会话"
              min-width="180"
            />
            <el-table-column
              prop="updateTime"
              label="最近更新"
              width="180"
            >
              <template slot-scope="{ row }">{{ parseTime(row.updateTime) || '-' }}</template>
            </el-table-column>
          </el-table>
          <el-button
            class="new-button"
            type="primary"
            size="small"
            @click="handleNewSession"
          >
            新建会话
          </el-button>
        </el-card>
      </el-col>
      <el-col
        :xs="24"
        :lg="12"
      >
        <AgentList
          :agents="commonAgents"
          :loading="agentLoading"
          @open-agent="openAgent"
          @new="handleNewSession"
        />
      </el-col>
    </el-row>
  </div>
</template>
<script>
import { UsageApi } from '@/api/ai/usage'
import { SessionApi } from '@/api/ai/session'
import { AgentApi } from '@/api/ai/agent'
import AgentList from './components/AgentList.vue'
export default {
  name: 'AiHome',
  components: { AgentList },
  data() {
    return {
      days: 7,
      usage: null,
      usageLoading: false,
      sessionLoading: false,
      agentLoading: false,
      sessions: [],
      agents: []
    }
  },
  computed: {
    recentSessions() {
      return this.sessions
        .slice()
        .sort((a, b) => String(b.updateTime || '').localeCompare(String(a.updateTime || '')))
        .slice(0, 5)
    },
    commonAgents() {
      return this.agents.slice(0, 6)
    }
  },
  created() {
    this.loadData()
    this.loadUsage()
  },
  methods: {
    async loadUsage() {
      this.usageLoading = true
      this.usage = null
      try {
        const { data } = await UsageApi.getUsageMy(this.days)
        this.usage = data
      } finally {
        this.usageLoading = false
      }
    },
    loadData() {
      this.sessionLoading = true
      this.agentLoading = true
      Promise.all([SessionApi.getSessionMyList(), AgentApi.getAgentSimpleList()])
        .then(([sessions, agents]) => {
          this.sessions = sessions.data || sessions || []
          this.agents = agents.data || agents || []
        })
        .finally(() => {
          this.sessionLoading = false
          this.agentLoading = false
        })
    },
    handleNewSession() {
      this.$router.push({ name: 'AiSession', query: { open: '1' }})
    },
    openSession(row) {
      this.$router.push({ name: 'AiSession', query: { id: row.id }})
    },
    openSessionList() {
      this.$router.push({ name: 'AiSession' })
    },
    openAgent(id) {
      this.$router.push({ name: 'AiSession', query: { agentId: id }})
    }
  }
}
</script>
<style scoped>
.home-row {
  margin-top: 16px;
}
.panel-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.new-button {
  margin-top: 12px;
}
.ai-home-agent-list {
  height: 100%;
}
</style>
