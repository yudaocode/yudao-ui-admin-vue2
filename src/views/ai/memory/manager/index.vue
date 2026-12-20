<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      :model="queryParams"
      :inline="true"
      size="small"
      @submit.native.prevent
    >
      <el-form-item
        label="Agent 编号"
        prop="agentId"
      >
        <el-input-number
          v-model="queryParams.agentId"
          :min="1"
          controls-position="right"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          icon="el-icon-search"
          @click="handleQuery"
        >搜索</el-button>
        <el-button
          icon="el-icon-refresh"
          @click="resetQuery"
        >重置</el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
      stripe
    >
      <el-table-column
        label="编号"
        prop="id"
        width="90"
      />
      <el-table-column
        label="Agent"
        prop="agentId"
        width="100"
      />
      <el-table-column
        label="记忆内容"
        prop="content"
        min-width="420"
        show-overflow-tooltip
      />
      <el-table-column
        label="更新时间"
        prop="updateTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.updateTime) || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="145"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['ai:memory:delete']"
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
          <el-button
            v-hasPermi="['ai:memory:query']"
            type="text"
            size="mini"
            @click="openDetail(scope.row)"
          >
            详情
          </el-button>
          <el-button
            v-hasPermi="['ai:memory:update']"
            type="text"
            size="mini"
            @click="edit(scope.row)"
          >
            修改
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <memory-detail ref="detail" />
  </div>
</template>
<script>
import { MemoryApi } from '@/api/ai/memory'
import MemoryDetail from './MemoryDetail.vue'
export default {
  name: 'AiMemoryManager',
  components: { MemoryDetail },
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, agentId: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    async edit(row) {
      const { data } = await MemoryApi.getMemory(row.id)
      if (!data) return this.$message.warning('记忆不存在')
      const result = await this.$prompt('记忆正文', '修改记忆', {
        inputType: 'textarea',
        inputValue: data.content,
        inputPattern: /\S/
      }).catch(() => null)
      if (!result) return
      await MemoryApi.updateMemory({ id: row.id, content: result.value })
      this.getList()
    },
    getList() {
      this.loading = true
      return MemoryApi.getMemoryPage(this.queryParams)
        .then((response) => {
          const data = response.data || {}
          this.list = data?.list || data?.records || []
          this.total = data?.total || 0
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
    async openDetail(row) {
      const { data } = await MemoryApi.getMemory(row.id)
      if (!data) return this.$message.warning('记忆不存在')
      this.$refs.detail.open(data)
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该记忆吗？')
        .then(() => MemoryApi.deleteMemory(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
