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
      <el-form-item
        label="编码"
        prop="code"
      >
        <el-input
          v-model="queryParams.code"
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
          v-hasPermi="['report:aj:dashboard:create']"
          type="primary"
          plain
          icon="el-icon-plus"
          @click="openForm('create')"
        >
          新增
        </el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
      stripe
    >
      <el-table-column
        label="ID"
        prop="id"
        width="80"
      />
      <el-table-column
        label="编码"
        prop="code"
        min-width="140"
      />
      <el-table-column
        label="名称"
        prop="name"
        min-width="140"
      />
      <el-table-column
        label="类型"
        prop="type"
        min-width="120"
      />
      <el-table-column
        label="状态"
        prop="status"
        width="90"
      >
        <template slot-scope="scope">
          <dict-tag
            :type="DICT_TYPE.COMMON_STATUS"
            :value="scope.row.status"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="260"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['report:aj:dashboard:update']"
            type="text"
            size="mini"
            @click="openForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['report:aj:dashboard:query']"
            type="text"
            size="mini"
            @click="$router.push('/report/aj/dashboard/viewer/' + scope.row.id)"
          >
            预览
          </el-button>
          <el-button
            v-hasPermi="['report:aj:dashboard:design']"
            type="text"
            size="mini"
            @click="
              $router.push({
                path: '/report/aj/dashboard/designer',
                query: { reportCode: scope.row.reportCode || scope.row.code }
              })
            "
          >
            设计
          </el-button>
          <el-button
            v-hasPermi="['report:aj:dashboard:create']"
            type="text"
            size="mini"
            @click="openCopy(scope.row)"
          >
            复制
          </el-button>
          <el-button
            v-hasPermi="['report:aj:dashboard:delete']"
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
          <el-button
            v-hasPermi="['report:aj:dashboard:share']"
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
    <Pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <report-form
      ref="form"
      @success="getList"
    />
    <dashboard-copy-form
      ref="copyForm"
      @success="getList"
    />
  </div>
</template>
<script>
import ShareCreateForm from '../share/components/ShareCreateForm.vue'
import ReportForm from './modules/form.vue'
import DashboardCopyForm from './components/DashboardCopyForm.vue'
import * as DashboardApi from '@/api/report/ajreport/dashboard'
import { DICT_TYPE } from '@/utils/dict'
export default {
  name: 'ReportAjDashboard',
  components: { ShareCreateForm, ReportForm, DashboardCopyForm },
  data() {
    return {
      DICT_TYPE,
      loading: true,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, code: undefined, name: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      return DashboardApi.getDashboardPage(this.queryParams)
        .then((res) => {
          this.list = res.data.list
          this.total = res.data.total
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
    openForm(type, id) {
      this.$refs.form.open(type, id)
    },
    openCopy(row) {
      this.$refs.copyForm.open(row)
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该大屏吗？')
        .then(() => DashboardApi.deleteDashboard(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          return this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
