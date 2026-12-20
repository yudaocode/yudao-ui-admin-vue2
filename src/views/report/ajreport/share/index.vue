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
        label="分享编码"
        prop="code"
      >
        <el-input
          v-model="queryParams.code"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="报表名称"
        prop="reportName"
      >
        <el-input
          v-model="queryParams.reportName"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="报表编码"
        prop="reportCode"
      >
        <el-input
          v-model="queryParams.reportCode"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="有效期"
        prop="validDays"
      >
        <el-select
          v-model="queryParams.validDays"
          clearable
        >
          <el-option
            v-for="d in days"
            :key="d.value"
            :label="d.label"
            :value="d.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button
          v-hasPermi="['report:aj:share:delete']"
          type="danger"
          plain
          :disabled="!ids.length"
          @click="handleDelete(ids)"
        >
          批量删除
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
      @selection-change="selectRows"
    >
      <el-table-column
        type="selection"
        width="48"
      />
      <el-table-column
        label="编号"
        prop="id"
        width="90"
      />
      <el-table-column
        label="报表编码"
        prop="reportCode"
        min-width="140"
      />
      <el-table-column
        label="名称"
        prop="reportName"
        min-width="180"
      />
      <el-table-column
        label="分享链接"
        prop="url"
        min-width="240"
        show-overflow-tooltip
      />
      <el-table-column
        label="有效期"
        prop="expireTime"
        :formatter="(row) => parseTime(row.expireTime)"
        width="180"
      />
      <el-table-column
        label="创建时间"
        prop="createTime"
        :formatter="(row) => parseTime(row.createTime)"
        width="180"
      />
      <el-table-column
        label="操作"
        width="220"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            size="mini"
            @click="copyUrl(scope.row)"
          >复制链接</el-button>
          <el-button
            v-hasPermi="['report:aj:share:delay']"
            type="text"
            size="mini"
            @click="delay(scope.row)"
          >
            延期
          </el-button>
          <el-button
            v-hasPermi="['report:aj:share:delete']"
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
import { getIntDictOptions } from '@/utils/dict'
import * as ShareApi from '@/api/report/ajreport/share'
export default {
  name: 'ReportAjShare',
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      ids: [],

      queryParams: {
        validDays: undefined,
        pageNo: 1,
        pageSize: 10,
        reportCode: undefined,
        code: undefined,
        reportName: undefined
      }
    }
  },
  computed: {
    days() {
      return getIntDictOptions('report_aj_share_valid_days')
    }
  },
  created() {
    this.getList()
  },
  methods: {
    selectRows(rows) {
      this.ids = rows.map((r) => r.id)
    },
    getList() {
      this.loading = true
      return ShareApi.getSharePage(this.queryParams)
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
    copyUrl(row) {
      if (!row.url) return
      if (!navigator.clipboard) return this.$modal.msgError('浏览器不支持复制')
      navigator.clipboard
        .writeText(window.location.origin + this.$router.resolve(row.url).href)
        .then(() => this.$modal.msgSuccess('链接已复制'))
        .catch(() => this.$modal.msgError('复制失败'))
    },
    delay(row) {
      this.$prompt('延期天数', '分享延期', { inputValue: '7', inputPattern: /^[0-9]\d*$/ })
        .then(({ value }) => ShareApi.delayShare({ id: row.id, validDays: Number(value) }))
        .then(() => {
          this.$modal.msgSuccess('延期成功')
          this.getList()
        })
        .catch(() => {})
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该数据吗？')
        .then(() => (Array.isArray(id) ? ShareApi.deleteShareList(id) : ShareApi.deleteShare(id)))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
