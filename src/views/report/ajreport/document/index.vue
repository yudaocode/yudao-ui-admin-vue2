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
          v-hasPermi="['report:aj:document:create']"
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
          v-hasPermi="['report:aj:document:delete']"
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
        <template slot-scope="{ row }"><dict-tag
          type="report_aj_report_type"
          :value="row.type"
        /></template>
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
        width="215"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['report:aj:document:update']"
            type="text"
            size="mini"
            @click="openForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['report:aj:document:query']"
            type="text"
            size="mini"
            @click="$router.push('/report/aj/document/viewer/' + scope.row.id)"
          >
            预览
          </el-button>
          <el-button
            v-hasPermi="['report:aj:document:design']"
            type="text"
            @click="design(scope.row)"
          >
            设计
          </el-button>
          <el-button
            v-hasPermi="['report:aj:document:create']"
            type="text"
            size="mini"
            @click="$refs.copy.open(scope.row)"
          >
            复制
          </el-button>
          <el-button
            v-hasPermi="['report:aj:document:delete']"
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
          <el-button
            v-hasPermi="['report:aj:document:share']"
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
    <report-form
      ref="form"
      @success="getList"
    />
  </div>
</template>
<script>
import ReportCopyForm from '../components/ReportCopyForm.vue'
import ShareCreateForm from '../share/components/ShareCreateForm.vue'
import ReportForm from './modules/form.vue'
import * as DocumentApi from '@/api/report/ajreport/document'
import { DICT_TYPE } from '@/utils/dict'
export default {
  name: 'ReportAjDocument',
  components: { ReportCopyForm, ShareCreateForm, ReportForm },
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
    copyReport: DocumentApi.copyDocument,
    getList() {
      this.loading = true
      return DocumentApi.getDocumentPage(this.queryParams)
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
    design(row) {
      this.$router.push({
        path: '/report/aj/document/' + row.type + '/designer',
        query: { reportCode: row.code }
      })
    },
    openForm(type, id) {
      this.$refs.form.open(type, id)
    },
    handleDelete(id) {
      const selected = this.ids.slice()
      this.$modal
        .confirm('确认删除所选数据报表吗？')
        .then(() => (id ? DocumentApi.deleteDocument(id) : DocumentApi.deleteDocumentList(selected)))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
