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
          v-hasPermi="['report:aj:data-set:create']"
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
          v-hasPermi="['report:aj:data-set:delete']"
          type="danger"
          plain
          :disabled="!ids.length"
          @click="handleDelete(ids)"
        >
          批量删除
        </el-button>
        <el-button
          v-hasPermi="['report:aj:data-set:query']"
          :disabled="!ids.length"
          @click="handleExport"
        >
          导出
        </el-button>
      </el-form-item>
      <el-form-item>
        <el-upload
          v-hasPermi="['report:aj:data-set:create']"
          action=""
          :http-request="handleImport"
          :show-file-list="false"
          accept=".json"
        >
          <el-button>导入</el-button>
        </el-upload>
      </el-form-item>
    </el-form>
    <el-dialog
      title="结果案例"
      :visible.sync="previewVisible"
    >
      <pre>{{ sample }}</pre>
    </el-dialog>
    <el-table
      v-loading="loading"
      :data="list"
      stripe
      @selection-change="selectRows"
    >
      <el-table-column
        type="selection"
        width="48"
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
            type="report_aj_data_set_type"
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
        width="200"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['report:aj:data-set:query']"
            type="text"
            size="mini"
            @click="preview(scope.row)"
          >
            预览
          </el-button>
          <el-button
            v-hasPermi="['report:aj:data-set:update']"
            type="text"
            size="mini"
            @click="openForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['report:aj:data-set:copy']"
            type="text"
            size="mini"
            @click="handleCopy(scope.row)"
          >
            复制
          </el-button>
          <el-button
            v-hasPermi="['report:aj:data-set:delete']"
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
import * as DataSetApi from '@/api/report/ajreport/data-set'
import { DICT_TYPE } from '@/utils/dict'
export default {
  name: 'ReportAjDataSet',
  components: { ReportForm },
  data() {
    return {
      DICT_TYPE,
      ids: [],
      sample: '',
      previewVisible: false,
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
    selectRows(rows) {
      this.ids = rows.map((item) => item.id)
    },
    async preview(row) {
      const { data } = await DataSetApi.getDataSet(row.id)
      this.sample = data.sampleResult || '{}'
      this.previewVisible = true
    },
    async handleImport({ file }) {
      const { data } = await DataSetApi.importDataSet(file)
      this.$message.success(
        '新建 ' + (data.createCodes || []).length + ' 个，跳过 ' + (data.existCodes || []).length + ' 个'
      )
      this.getList()
    },
    async handleExport() {
      const file = await DataSetApi.exportDataSet(this.ids)
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = 'dataset.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    },
    getList() {
      this.loading = true
      return DataSetApi.getDataSetPage(this.queryParams)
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
    async handleCopy(row) {
      const result = await this.$prompt('请输入新数据集编码', '复制数据集', {
        inputValue: row.code + '_copy',
        inputPattern: /\S/,
        inputErrorMessage: '请输入编码'
      }).catch(() => null)
      if (!result) return
      await DataSetApi.copyDataSet({ id: row.id, name: row.name + '副本', code: result.value.trim() })
      this.$message.success('复制成功')
      this.getList()
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该数据集吗？')
        .then(() => (Array.isArray(id) ? DataSetApi.deleteDataSetList(id) : DataSetApi.deleteDataSet(id)))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
