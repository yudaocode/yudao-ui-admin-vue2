<template>
  <div class="app-container">
    <doc-alert
      title="UReport2 报表"
      url="https://doc.iocoder.cn/report/ureport/"
    />
    <el-form
      ref="queryForm"
      :disabled="loading"
      :model="queryParams"
      :inline="true"
      size="small"
      @submit.native.prevent
    >
      <el-form-item
        label="模板名称"
        prop="name"
      >
        <el-input
          v-model="queryParams.name"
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
        <el-button
          v-hasPermi="['report:ureport:design']"
          plain
          type="primary"
          icon="el-icon-plus"
          @click="$refs.frame.open('designer')"
        >
          新建报表
        </el-button>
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
        width="180"
      />
      <el-table-column
        label="名称"
        prop="name"
        min-width="180"
      />
      <el-table-column
        label="创建时间"
        prop="createTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) }}</template>
      </el-table-column>
      <el-table-column
        label="更新时间"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.updateTime) }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="200"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['report:ureport:design']"
            :disabled="loading"
            type="text"
            size="mini"
            @click="$refs.frame.open('designer', scope.row.name)"
          >
            设计
          </el-button>
          <el-button
            v-hasPermi="['report:ureport:query', 'report:ureport:design']"
            :disabled="loading"
            type="text"
            size="mini"
            @click="$refs.frame.open('preview', scope.row.name)"
          >
            预览
          </el-button>
          <el-button
            v-hasPermi="['report:ureport:design']"
            :disabled="loading"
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
      :disabled="loading"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <u-report-frame
      ref="frame"
      @success="getList"
    />
  </div>
</template>
<script>
import UReportFrame from './modules/frame.vue'
import * as UReportApi from '@/api/report/ureport'
export default {
  name: 'UReport',
  components: { UReportFrame },
  data() {
    return {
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
    getList() {
      this.loading = true
      return UReportApi.getUReportFilePage(this.queryParams)
        .then((res) => {
          const data = res.data || {}
          this.list = data.list || []
          this.total = data.total || 0
        })
        .catch(() => {})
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
        .confirm('确认删除该报表模板吗？')
        .then(() => {
          this.loading = true
          return UReportApi.deleteUReportFile(id)
        })
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          return this.getList()
        })
        .catch(() => {
          this.loading = false
        })
    }
  }
}
</script>
