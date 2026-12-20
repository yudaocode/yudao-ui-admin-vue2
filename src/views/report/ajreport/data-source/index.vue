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
        label="数据源编码"
        prop="code"
      >
        <el-input
          v-model="queryParams.code"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="数据源名称"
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
          v-hasPermi="['report:aj:data-source:create']"
          type="primary"
          plain
          icon="el-icon-plus"
          @click="openForm('create')"
        >
          新增
        </el-button>
      </el-form-item>
      <el-form-item>
        <el-button
          v-hasPermi="['report:aj:data-source:delete']"
          type="danger"
          plain
          :disabled="!ids.length"
          @click="handleDelete()"
        >
          批量删除
        </el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
      stripe
      @selection-change="ids = $event.map((item) => item.id)"
    >
      <el-table-column
        type="selection"
        width="50"
      />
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
      >
        <template slot-scope="{ row }">
          <dict-tag
            type="report_aj_data_source_type"
            :value="row.type"
          />
        </template>
      </el-table-column>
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
        width="150"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['report:aj:data-source:update']"
            type="text"
            size="mini"
            @click="openForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['report:aj:data-source:delete']"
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
    <report-form
      ref="form"
      @success="getList"
    />
  </div>
</template>
<script>
import ReportForm from './modules/form.vue'
import { DataSourceApi } from '@/api/report/ajreport/data-source'
import { DICT_TYPE } from '@/utils/dict'
export default {
  name: 'ReportAjDataSource',
  components: { ReportForm },
  data() {
    return {
      DICT_TYPE,
      loading: true,
      list: [],
      ids: [],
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
      return DataSourceApi.getDataSourcePage(this.queryParams)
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
    handleDelete(id) {
      const selected = this.ids.slice()
      this.$modal
        .confirm('确认删除所选数据源吗？')
        .then(() => (id ? DataSourceApi.deleteDataSource(id) : DataSourceApi.deleteDataSourceList(selected)))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
