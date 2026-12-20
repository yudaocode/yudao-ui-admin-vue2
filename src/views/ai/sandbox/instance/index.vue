<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      :inline="true"
      :model="queryParams"
      @submit.native.prevent="handleQuery"
    >
      <el-form-item prop="sandboxConfigId">
        <el-input
          v-model="queryParams.sandboxConfigId"
          placeholder="请输入沙箱配置编号"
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
        prop="containerId"
        label="容器编号"
        min-width="180"
        show-overflow-tooltip
      />
      <el-table-column
        prop="workspacePath"
        label="工作目录"
        min-width="260"
        show-overflow-tooltip
      />
      <el-table-column
        prop="status"
        label="状态"
        width="100"
      >
        <template slot-scope="{ row }">
          <dict-tag
            type="ai_sandbox_instance_status"
            :value="row.status"
          />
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
  </div>
</template>
<script>
import { SandboxInstanceApi as Api } from '@/api/ai/sandbox/instance'
export default {
  name: 'AiSandboxInstance',
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, sandboxConfigId: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      return Api.getSandboxInstancePage(this.queryParams)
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
    }
  }
}
</script>
