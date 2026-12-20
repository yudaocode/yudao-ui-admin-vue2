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
        label="用户编号"
        prop="userId"
      >
        <el-input
          v-model="queryParams.userId"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          icon="el-icon-search"
          @click="handleQuery"
        >搜索</el-button>
        <el-button @click="resetSearch">重置</el-button>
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
        label="写作要求"
        prop="prompt"
        min-width="260"
        show-overflow-tooltip
      />
      <el-table-column
        label="模型"
        prop="model"
        width="160"
      />
      <el-table-column
        label="创建时间"
        prop="createTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="100"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['ai:write:delete']"
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >
            删除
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
  </div>
</template>
<script>
import { WriteApi } from '@/api/ai/creation/write'
export default {
  name: 'AiWriteManager',
  data() {
    return { loading: false, list: [], total: 0, queryParams: { pageNo: 1, pageSize: 10, userId: undefined }}
  },
  created() {
    this.getList()
  },
  methods: {
    resetSearch() {
      this.queryParams.userId = undefined
      this.handleQuery()
    },
    getList() {
      this.loading = true
      return WriteApi.getWritePage(this.queryParams)
        .then((res) => {
          const data = res.data || {}
          this.list = data.list || data.records || []
          this.total = data.total || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该文章吗？')
        .then(() => WriteApi.deleteWrite(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
