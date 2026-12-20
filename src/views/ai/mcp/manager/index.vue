<template>
  <div class="app-container">
    <el-form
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
        <template slot-scope="{ row }">
          <dict-tag
            :type="DICT_TYPE.COMMON_STATUS"
            :value="row.status"
          />
        </template>
      </el-table-column>
      <el-table-column
        prop="publicStatus"
        label="公开状态"
        width="110"
      >
        <template slot-scope="{ row }">{{ row.publicStatus ? '已公开' : '未公开' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="140"
      >
        <template slot-scope="{ row }">
          <el-button
            v-hasPermi="['ai:mcp:query']"
            type="text"
            @click="showDetail(row)"
          >详情</el-button>
          <el-button
            v-hasPermi="['ai:mcp:public']"
            type="text"
            @click="changePublic(row)"
          >
            {{ row.publicStatus ? '取消公开' : '公开' }}
          </el-button>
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
    <el-dialog
      :visible.sync="detailVisible"
      title="详情"
      append-to-body
      width="550px"
    >
      <el-descriptions
        :column="1"
        border
      >
        <el-descriptions-item label="名称">{{ detail.name }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ detail.status === 0 ? '开启' : '关闭' }}</el-descriptions-item>
        <el-descriptions-item label="传输方式">{{ detail.transport }}</el-descriptions-item>
        <el-descriptions-item label="允许工具">
          {{ (detail.allowedTools || []).join('、') || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="确认工具">
          {{ (detail.confirmTools || []).join('、') || '-' }}
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script>
import { McpApi as Api } from '@/api/ai/mcp'

export default {
  name: 'AiMcpManager',
  data() {
    return {
      detailVisible: false,
      detail: {},
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, name: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    async showDetail(row) {
      const { data } = await Api.getMcp(row.id)
      if (!data) return
      this.detail = data
      this.detailVisible = true
    },
    async changePublic(row) {
      if (
        !(await this.$confirm('确认修改公开状态？')
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      await Api.updateMcpPublicStatus(row.id, !row.publicStatus)
      await this.getList()
    },
    getList() {
      this.loading = true
      return Api.getMcpPage(this.queryParams)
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
      this.queryParams.name = undefined
      this.handleQuery()
    }
  }
}
</script>
