<template>
  <el-dialog
    title="会话明细"
    :visible.sync="visible"
    width="1000px"
    append-to-body
  >
    <el-descriptions
      v-if="session"
      :column="3"
      border
    >
      <el-descriptions-item label="编号">{{ session.id }}</el-descriptions-item>
      <el-descriptions-item label="标题">{{ session.title }}</el-descriptions-item>
      <el-descriptions-item label="Agent">{{ session.agentName || session.agentId }}</el-descriptions-item>
      <el-descriptions-item label="用户">{{ session.userNickname || session.userId }}</el-descriptions-item>
      <el-descriptions-item label="模型">{{ session.modelName || 'Agent 默认模型' }}</el-descriptions-item>
      <el-descriptions-item label="消息数">{{ session.messageCount || '-' }}</el-descriptions-item>
      <el-descriptions-item label="联网搜索">{{ session.webSearch ? '开启' : '关闭' }}</el-descriptions-item>
      <el-descriptions-item label="思考档位">{{ session.reasoningLevel || '-' }}</el-descriptions-item>
      <el-descriptions-item label="Token 总量">
        {{ session.totalTokens == null ? '-' : session.totalTokens }}
      </el-descriptions-item>
    </el-descriptions>
    <el-table
      v-if="messageQueryable"
      v-loading="loading"
      :data="list"
      row-key="id"
      max-height="520"
      border
    >
      <el-table-column
        label="编号"
        prop="id"
        width="80"
      />
      <el-table-column
        label="角色"
        prop="role"
        width="90"
      >
        <template slot-scope="{ row }">
          {{ { user: '用户', assistant: '助手', system: '系统', tool: '工具' }[row.role] || row.role }}
        </template>
      </el-table-column>
      <el-table-column
        label="状态"
        prop="status"
        width="90"
      >
        <template slot-scope="{ row }">
          {{ ['生成中', '完成', '失败', '已停止'][row.status] || '-' }}
        </template>
      </el-table-column>
      <el-table-column
        label="内容"
        min-width="480"
      >
        <template slot-scope="scope">
          <div
            v-for="(file, i) in scope.row.attachments"
            :key="'file-' + i"
          >
            <a
              v-if="/^https?:\/\//i.test(file.url)"
              :href="file.url"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ file.name }}
            </a>
            <span v-else>{{ file.name }}</span>
          </div>
          <div class="message-content">{{ getContent(scope.row) }}</div>
        </template>
      </el-table-column>
      <el-table-column
        label="模型"
        prop="model"
        width="140"
      />
      <el-table-column
        label="创建时间"
        prop="createTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) || '-' }}</template>
      </el-table-column>
    </el-table>
    <Pagination
      v-if="messageQueryable"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
  </el-dialog>
</template>
<script>
import { checkPermi } from '@/utils/permission'
import { SessionMessageApi } from '@/api/ai/session/message'
export default {
  name: 'AiSessionDetail',
  data() {
    return {
      messageQueryable: checkPermi(['ai:session:query-message']),
      visible: false,
      loading: false,
      session: null,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, sessionId: undefined }
    }
  },
  methods: {
    open(row) {
      this.session = row
      this.queryParams.sessionId = row.id
      this.queryParams.pageNo = 1
      this.visible = true
      this.list = []
      if (!this.messageQueryable) return
      this.getList()
    },
    getList() {
      this.loading = true
      return SessionMessageApi.getSessionMessagePage(this.queryParams)
        .then((response) => {
          const data = response.data || {}
          this.list = data.list || data.records || []
          this.total = data.total || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    getContent(row) {
      if (!row) return ''
      if (row.parts?.length) {
        return row.parts
          .map(
            (part) =>
              part.notice?.text || part.text || (part.toolCall ? JSON.stringify(part.toolCall, null, 2) : '')
          )
          .filter(Boolean)
          .join('\n')
      }
      if (typeof row.content === 'string') return row.content
      if (row.content) return JSON.stringify(row.content)
      return row.text || row.message || ''
    }
  }
}
</script>
<style scoped>
.message-content {
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
