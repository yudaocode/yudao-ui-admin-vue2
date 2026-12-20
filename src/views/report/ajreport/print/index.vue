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
        label="名称"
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
          v-hasPermi="['report:aj:print:create']"
          type="primary"
          icon="el-icon-plus"
          @click="openForm('create')"
        >
          新增
        </el-button>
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
        label="名称"
        prop="name"
        min-width="180"
      />
      <el-table-column
        label="创建时间"
        prop="createTime"
        :formatter="(row) => parseTime(row.createTime)"
        width="180"
      />
      <el-table-column
        label="操作"
        width="200"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['report:aj:print:update']"
            type="text"
            size="mini"
            @click="openForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['report:aj:print:query', 'report:aj:print:design']"
            type="text"
            size="mini"
            @click="$router.push('/report/aj/print/viewer/' + scope.row.id)"
          >
            预览
          </el-button>
          <el-button
            v-hasPermi="['report:aj:print:design']"
            type="text"
            @click="design(scope.row)"
          >
            设计
          </el-button>
          <el-button
            v-hasPermi="['report:aj:print:create']"
            type="text"
            size="mini"
            @click="$refs.copy.open(scope.row)"
          >
            复制
          </el-button>
          <el-button
            v-hasPermi="['report:aj:print:delete']"
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
          <el-button
            v-hasPermi="['report:aj:print:share']"
            type="text"
            size="mini"
            @click="$refs.share.open(scope.row.code)"
          >
            分享
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <share-create-form ref="share" />
    <report-copy-form
      ref="copy"
      :copy="copyReport"
      @success="getList"
    />
    <Pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <print-form
      ref="form"
      @success="getList"
    />
  </div>
</template>
<script>
import ReportCopyForm from '../components/ReportCopyForm.vue'
import ShareCreateForm from '../share/components/ShareCreateForm.vue'
import * as PrintApi from '@/api/report/ajreport/print'
import PrintForm from './modules/form.vue'
export default {
  name: 'ReportAjPrint',
  components: { ReportCopyForm, ShareCreateForm, PrintForm },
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
    copyReport: PrintApi.copyPrint,
    design(row) {
      this.$router.push({ path: '/report/aj/print/designer', query: { id: row.id }})
    },
    openForm(type, id) {
      this.$refs.form.open(type, id)
    },
    getList() {
      this.loading = true
      return PrintApi.getPrintPage(this.queryParams)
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
    resetQuery() {
      this.$refs.queryForm.resetFields()
      this.handleQuery()
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该打印模板吗？')
        .then(() => PrintApi.deletePrint(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
