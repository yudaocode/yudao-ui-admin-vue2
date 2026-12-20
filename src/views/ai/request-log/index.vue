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
        label="模型标识"
        prop="model"
      >
        <el-input
          v-model="queryParams.model"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="Agent 编号"
        prop="agentId"
      >
        <el-input
          v-model="queryParams.agentId"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="用户编号"
        prop="userId"
      >
        <el-input
          v-model="queryParams.userId"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="模型编号"
        prop="modelId"
      >
        <el-input
          v-model="queryParams.modelId"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="请求编号"
        prop="requestId"
      >
        <el-input
          v-model="queryParams.requestId"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="会话编号"
        prop="sessionId"
      >
        <el-input
          v-model="queryParams.sessionId"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="业务类型"
        prop="bizType"
      >
        <el-select
          v-model="queryParams.bizType"
          clearable
        >
          <el-option
            v-for="d in getDictDatas('ai_request_log_biz_type')"
            :key="d.value"
            :label="d.label"
            :value="d.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        label="平台"
        prop="platform"
      >
        <el-select
          v-model="queryParams.platform"
          clearable
        >
          <el-option
            v-for="d in getDictDatas('ai_platform')"
            :key="d.value"
            :label="d.label"
            :value="d.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        label="状态"
        prop="status"
      >
        <el-select
          v-model="queryParams.status"
          clearable
        >
          <el-option
            v-for="d in getDictDatas('ai_request_log_status')"
            :key="d.value"
            :label="d.label"
            :value="d.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        label="请求时间"
        prop="beginTime"
      >
        <el-date-picker
          v-model="queryParams.beginTime"
          type="datetimerange"
          value-format="yyyy-MM-dd HH:mm:ss"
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
    <request-log-statistics ref="stats" />
    <request-log-detail ref="detail" />
    <el-table
      v-loading="loading"
      :data="list"
      stripe
    >
      <el-table-column
        label="请求编号"
        prop="requestId"
        min-width="180"
        show-overflow-tooltip
      />
      <el-table-column
        label="用户"
        prop="userNickname"
      />
      <el-table-column
        label="平台"
        prop="platform"
      >
        <template slot-scope="{ row }"><dict-tag
          type="ai_platform"
          :value="row.platform"
        /></template>
      </el-table-column>
      <el-table-column
        label="模型"
        prop="model"
        min-width="140"
      />
      <el-table-column
        label="状态"
        prop="status"
      >
        <template slot-scope="{ row }">
          <dict-tag
            type="ai_request_log_status"
            :value="row.status"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="耗时（毫秒）"
        prop="duration"
      />
      <el-table-column
        label="Token 合计"
        prop="totalTokens"
      />
      <el-table-column
        label="开始时间"
        width="170"
      >
        <template slot-scope="{ row }">{{ parseTime(row.beginTime) }}</template>
      </el-table-column>
      <el-table-column label="操作">
        <template slot-scope="{ row }">
          <el-button
            v-hasPermi="['ai:request-log:query']"
            type="text"
            @click="$refs.detail.open(row.id)"
          >
            查看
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
import RequestLogDetail from './RequestLogDetail.vue'
import RequestLogStatistics from './RequestLogStatistics.vue'
import { RequestLogApi } from '@/api/ai/request-log'
export default {
  name: 'AiRequestlog',
  components: { RequestLogDetail, RequestLogStatistics },
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      filters: {},
      queryParams: {
        agentId: undefined,
        userId: undefined,
        modelId: undefined,
        requestId: undefined,
        sessionId: undefined,
        bizType: undefined,
        platform: undefined,
        status: undefined,
        pageNo: 1,
        pageSize: 10,
        model: undefined,
        beginTime: []
      }
    }
  },
  mounted() {
    this.handleQuery()
  },
  methods: {
    getList() {
      const filters = this.filters
      const page = this.queryParams.pageNo
      const size = this.queryParams.pageSize
      const current = () =>
        filters === this.filters && page === this.queryParams.pageNo && size === this.queryParams.pageSize
      this.loading = true
      return RequestLogApi.getRequestLogPage({
        ...this.filters,
        pageNo: this.queryParams.pageNo,
        pageSize: this.queryParams.pageSize
      })
        .then((res) => {
          if (!current()) return
          const data = res.data || {}
          this.list = data.list || data.records || []
          this.total = data.total || 0
        })
        .finally(() => {
          if (current()) this.loading = false
        })
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.filters = { ...this.queryParams }
      this.$refs.stats.getStatistics(this.filters)
      this.getList()
    },
    resetQuery() {
      this.$refs.queryForm.resetFields()
      this.handleQuery()
    }
  }
}
</script>
