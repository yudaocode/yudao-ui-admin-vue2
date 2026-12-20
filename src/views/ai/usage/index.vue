<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      :inline="true"
      :model="queryParams"
    >
      <el-form-item
        label="时间范围"
        prop="beginTime"
      >
        <el-date-picker
          v-model="queryParams.beginTime"
          type="datetimerange"
          value-format="yyyy-MM-dd HH:mm:ss"
        />
      </el-form-item>
      <el-form-item
        label="分组"
        prop="dimension"
      >
        <el-select v-model="queryParams.dimension">
          <el-option
            v-for="item in dimensions"
            :key="item.key"
            :value="item.key"
            :label="item.name"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        label="趋势"
        prop="granularity"
      >
        <el-radio-group v-model="queryParams.granularity">
          <el-radio-button label="day">按天</el-radio-button>
          <el-radio-button label="hour">按小时</el-radio-button>
        </el-radio-group>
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
      <el-form-item>
        <el-button
          type="primary"
          @click="handleQuery"
        >搜索</el-button>
        <el-button @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>
    <el-descriptions
      border
      :column="4"
    >
      <el-descriptions-item
        v-for="column in columns"
        :key="column.prop"
        :label="column.label"
      >
        {{ summary[column.prop] == null ? '-' : summary[column.prop] }}
      </el-descriptions-item>
    </el-descriptions>
    <h4>用量趋势</h4>
    <div
      ref="chart"
      style="height: 320px"
    />
    <h4>用量明细</h4>
    <el-table
      v-loading="loading"
      :data="list"
      stripe
    >
      <el-table-column :label="group.name">
        <template slot-scope="{ row }">{{ row[group.prop] || row[group.key + 'Id'] || '-' }}</template>
      </el-table-column>
      <el-table-column
        v-for="column in columns"
        :key="column.prop"
        v-bind="column"
      />
    </el-table>
    <Pagination
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
  </div>
</template>
<script>
import * as echarts from 'echarts'
import { UsageApi } from '@/api/ai/usage'
export default {
  name: 'AiUsage',
  data() {
    return {
      dimensions: [
        { name: '用户', key: 'user', prop: 'userNickname' },
        { name: 'Agent', key: 'agent', prop: 'agentName' },
        { name: '模型', key: 'model', prop: 'modelName' },
        { name: '日期', key: 'date', prop: 'date' }
      ],
      columns: [
        { label: '请求数', prop: 'requestCount' },
        { label: '失败数', prop: 'failCount' },
        { label: '输入 Token', prop: 'inputTokens' },
        { label: '输出 Token', prop: 'outputTokens' },
        { label: 'Token 合计', prop: 'totalTokens' }
      ],
      list: [],
      total: 0,
      loading: false,
      summary: {},
      trend: [],
      group: {},
      filters: {},
      queryParams: {
        agentId: undefined,
        userId: undefined,
        modelId: undefined,
        pageNo: 1,
        pageSize: 10,
        dimension: 'user',
        granularity: 'day',
        beginTime: [
          this.parseTime(Date.now() - 6 * 86400000, '{y}-{m}-{d} 00:00:00'),
          this.parseTime(Date.now(), '{y}-{m}-{d} 23:59:59')
        ]
      }
    }
  },
  beforeDestroy() {
    this.observer.disconnect()
    this.chart.dispose()
  },
  mounted() {
    this.chart = echarts.init(this.$refs.chart)
    this.observer = new ResizeObserver(() => this.chart.resize())
    this.observer.observe(this.$refs.chart)
    this.queryParams.agentId = this.$route.query.agentId
    this.handleQuery()
  },
  methods: {
    async getList(refresh = false, submitted) {
      if (refresh === true && !submitted) this.filters = { ...this.queryParams }
      const params = submitted || {
        ...this.filters,
        pageNo: this.queryParams.pageNo,
        pageSize: this.queryParams.pageSize
      }
      if (this.loading) {
        this.pendingRefresh = { refresh: this.pendingRefresh?.refresh || refresh === true, params }
        return
      }
      this.loading = true

      try {
        const [page, summary, trend] = await Promise.all([
          UsageApi.getUsagePage(params),
          refresh === true && UsageApi.getUsageSummary(params),
          refresh === true && UsageApi.getUsageTrendList(params)
        ])
        this.list = page.data?.list || []
        this.total = page.data?.total || 0
        this.group = this.dimensions.find((item) => item.key === params.dimension)
        if (refresh !== true || this._isDestroyed) return
        this.summary = summary.data || {}
        this.trend = trend.data || []
        this.chart.setOption(
          {
            tooltip: { trigger: 'axis' },
            legend: {},
            xAxis: { type: 'category', data: this.trend.map((t) => t.time) },
            yAxis: [{ type: 'value' }, { type: 'value' }],
            series: this.columns.map((col, index) => ({
              type: 'line',
              name: col.label,
              yAxisIndex: index < 2 ? 0 : 1,
              data: this.trend.map((t) => t[col.prop])
            }))
          },
          true
        )
      } finally {
        this.loading = false
        if (this.pendingRefresh != null && !this._isDestroyed) {
          const refreshAgain = this.pendingRefresh
          this.pendingRefresh = null
          this.getList(refreshAgain.refresh, refreshAgain.params)
        }
      }
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList(true)
    },
    resetQuery() {
      this.$refs.queryForm.resetFields()
      this.handleQuery()
    }
  }
}
</script>
