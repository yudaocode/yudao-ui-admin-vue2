<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      :inline="true"
      :model="queryParams"
      @submit.native.prevent="handleQuery"
    >
      <el-form-item prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入关键词"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          @click="handleQuery"
        >搜索</el-button>
        <el-button @click="resetQuery">重置</el-button>
        <el-button
          type="primary"
          @click="$refs.editor.open()"
        >新增 Agent</el-button>
        <el-button @click="$refs.draft.open()">智能创建</el-button>
        <el-button @click="$router.push({ name: 'AiAgentMarket' })">Agent 市场</el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
    >
      <el-table-column
        prop="id"
        label="编号"
        width="100"
      />
      <el-table-column
        prop="name"
        label="名称"
        min-width="180"
        show-overflow-tooltip
      />
      <el-table-column
        prop="description"
        label="描述"
        min-width="260"
        show-overflow-tooltip
      />
      <el-table-column
        prop="status"
        label="状态"
        width="100"
      >
        <template slot-scope="{ row }"><dict-tag
          type="common_status"
          :value="row.status"
        /></template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="210"
      >
        <template slot-scope="scope">
          <el-button
            v-if="scope.row.status === 0"
            type="text"
            @click="$router.push({ name: 'AiSession', query: { agentId: scope.row.id } })"
          >
            开始对话
          </el-button>
          <el-button
            type="text"
            @click="$refs.editor.open(scope.row.id).catch(() => {})"
          >编辑</el-button>
          <el-button
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <agent-draft-form
      ref="draft"
      @success="$refs.editor.open(null, $event)"
    />
    <AgentForm
      ref="editor"
      @success="getList"
    />
  </div>
</template>
<script>
import AgentDraftForm from '../AgentDraftForm.vue'
import AgentForm from '../AgentForm.vue'
import { AgentApi as Api } from '@/api/ai/agent'
export default {
  name: 'AiAgentMy',
  components: { AgentForm, AgentDraftForm },
  data() {
    return { loading: false, list: [], total: 0, queryParams: { pageNo: 1, pageSize: 10, name: undefined }}
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      return Api.getAgentMyPage(this.queryParams)
        .then((res) => {
          const data = res.data || {}
          this.list = data.list || data.records || (Array.isArray(data) ? data : [])
          this.total = data.total || this.list.length
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    resetQuery() {
      this.$refs.queryForm.resetFields()
      this.handleQuery()
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该数据吗？')
        .then(() => Api.deleteAgentMy(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
