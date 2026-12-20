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
        label="关键字"
        prop="title"
      >
        <el-input
          v-model="queryParams.title"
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
      :show-overflow-tooltip="true"
    >
      <el-table-column
        label="编号"
        prop="id"
        width="90"
      />
      <el-table-column
        label="PPT 标题"
        prop="title"
        min-width="180"
      />
      <el-table-column
        label="已完成页数"
        prop="finishCount"
        min-width="140"
      />
      <el-table-column
        label="状态"
        prop="status"
        width="110"
      >
        <template slot-scope="{ row }">
          <span :title="row.errorMessage">{{ statusNames[row.status] || row.status }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        prop="createTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="220"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['ai:ppt:query']"
            type="text"
            size="mini"
            @click="openDetail(scope.row)"
          >
            查看
          </el-button>
          <el-button
            v-for="format in ['pptx', 'pdf']"
            :key="format"
            v-hasPermi="['ai:ppt:query']"
            type="text"
            :loading="exporting === scope.row.id"
            :disabled="scope.row.status !== 20"
            @click="download(scope.row, format)"
          >
            {{ format.toUpperCase() }}
          </el-button>
          <el-button
            v-hasPermi="['ai:ppt:delete']"
            type="text"
            size="mini"
            :disabled="scope.row.status === 10"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <creation-detail ref="detail" />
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
import CreationDetail from '@/views/ai/creation/CreationDetail.vue'
import { saveAs } from 'file-saver'
import { PptApi as Api } from '@/api/ai/creation/ppt'
export default {
  name: 'AiPptManager',
  components: { CreationDetail },
  data() {
    return {
      statusNames: { 10: '进行中', 20: '已完成', 30: '已失败' },
      exporting: null,
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, title: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      return Api.getPptPage(this.queryParams)
        .then((response) => {
          const data = response.data || {}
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
    resetQuery() {
      this.$refs.queryForm.resetFields()
      this.handleQuery()
    },
    async download(row, format) {
      if (this.exporting != null) return
      this.exporting = row.id
      try {
        saveAs(await Api.exportPpt(row.id, format), row.title + '.' + format)
      } finally {
        this.exporting = null
      }
    },
    async openDetail(row) {
      const { data } = await Api.getPpt(row.id)
      if (data) this.$refs.detail.open(data)
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该数据吗？')
        .then(() => Api.deletePpt(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
