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
        label="工作流编号"
        prop="workflowId"
      >
        <el-input
          v-model.trim="queryParams.workflowId"
          clearable
        />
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
            v-for="status in [10, 20, 30, 40, 50]"
            :key="status"
            :label="statusLabel({ status })"
            :value="status"
          />
        </el-select>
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
    >
      <el-table-column
        label="编号"
        prop="id"
        width="90"
      />
      <el-table-column
        label="工作流"
        prop="workflowName"
        min-width="180"
      />
      <el-table-column
        label="状态"
        prop="status"
        :formatter="statusLabel"
        width="110"
      />
      <el-table-column
        label="开始时间"
        prop="createTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="180"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            size="mini"
            @click="openDetail(scope.row)"
          >查看</el-button>
          <el-button
            v-if="isRunning(scope.row)"
            v-hasPermi="['ai:workflow:test']"
            type="text"
            size="mini"
            @click="stop(scope.row)"
          >
            停止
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
    <el-dialog
      title="工作流运行详情"
      :visible.sync="detailVisible"
      width="900px"
      append-to-body
      @close="closeDetail"
    >
      <el-descriptions
        v-if="detail"
        :column="3"
        border
      >
        <el-descriptions-item label="编号">{{ detail.id }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ statusLabel(detail) }}</el-descriptions-item>
        <el-descriptions-item label="工作流">
          {{ detail.workflowName || detail.workflowId }}
        </el-descriptions-item>
      </el-descriptions>
      <el-table
        :data="detail && (detail.nodes || detail.nodeRuns || [])"
        stripe
        max-height="420"
      >
        <el-table-column
          label="节点"
          prop="nodeKey"
        />
        <el-table-column
          label="状态"
          prop="status"
          :formatter="statusLabel"
        />
        <el-table-column
          label="耗时（毫秒）"
          prop="duration"
        />
        <el-table-column
          label="错误信息"
          prop="errorMessage"
          show-overflow-tooltip
        />
        <el-table-column label="操作">
          <template slot-scope="{ row }">
            <el-button
              type="text"
              @click="showNode(row)"
            >查看输入输出</el-button>
          </template>
        </el-table-column>
      </el-table>
      <node-confirm
        v-for="node in pendingNodes"
        :key="[detail.id, node.nodeKey, node.iterationIndex].join(':')"
        :run-id="detail.id"
        :node="node"
        @submitted="loadDetail(detail.id)"
      />
      <el-dialog
        title="节点详情"
        :visible.sync="nodeVisible"
        append-to-body
      >
        <pre>{{ nodeDetail }}</pre>
      </el-dialog>
      <span slot="footer">
        <el-button
          v-if="detail && isRunning(detail)"
          v-hasPermi="['ai:workflow:test']"
          type="danger"
          @click="stop(detail)"
        >
          停止运行
        </el-button>
        <el-button @click="detailVisible = false">关闭</el-button>
      </span>
    </el-dialog>
  </div>
</template>
<script>
import NodeConfirm from './NodeConfirm.vue'
import { WorkflowRunApi } from '@/api/ai/workflow/run'
export default {
  name: 'AiWorkflowRecords',
  components: { NodeConfirm },
  beforeRouteUpdate(to, from, next) {
    clearTimeout(this.timer)
    this.detailVisible = false
    this.queryParams.workflowId = to.query.workflowId
    this.handleQuery()
    next()
  },
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      detail: null,
      detailId: undefined,
      nodeVisible: false,
      nodeDetail: null,
      detailVisible: false,
      timer: null,
      queryParams: { pageNo: 1, pageSize: 10, workflowId: this.$route.query.workflowId, status: undefined }
    }
  },
  computed: {
    pendingNodes() {
      return this.detailVisible && this.detail?.status === 50
        ? (this.detail.nodes || []).filter((node) => node.status === 50)
        : []
    }
  },
  created() {
    this.getList()
  },
  beforeDestroy() {
    clearTimeout(this.timer)
  },
  methods: {
    statusLabel(row) {
      return (
        { 10: '运行中', 20: '成功', 30: '失败', 40: '已取消', 50: '等待确认', 60: '未执行' }[row.status] ||
        row.status
      )
    },
    getList() {
      this.loading = true
      return WorkflowRunApi.getWorkflowRunPage(this.queryParams)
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
      this.queryParams.workflowId = this.$route.query.workflowId
      this.queryParams.status = undefined
      this.handleQuery()
    },
    isRunning(row) {
      return row && [10, 50].includes(row.status)
    },
    async showNode(row) {
      const id = this.detailId
      const { data } = await WorkflowRunApi.getWorkflowRunNode(id, row.nodeKey, row.iterationIndex)
      if (!this.detailVisible || this.detailId !== id) return
      this.nodeDetail = JSON.stringify(data, null, 2)
      this.nodeVisible = true
    },
    closeDetail() {
      clearTimeout(this.timer)
      this.detailId = undefined
      this.detail = null
      this.nodeVisible = false
    },
    openDetail(row) {
      this.detailId = row.id
      this.detailVisible = true
      this.loadDetail(row.id)
    },
    loadDetail(id) {
      if (!this.detailVisible || this.detailId !== id) return
      clearTimeout(this.timer)
      return WorkflowRunApi.getWorkflowRun(id).then((response) => {
        if (this._isDestroyed || !this.detailVisible || this.detailId !== id) return
        this.detail = response.data || {}
        if (this.detail && this.isRunning(this.detail)) {
          this.timer = setTimeout(() => this.loadDetail(id), 1000)
        }
      })
    },
    stop(row) {
      this.$modal
        .confirm('确认停止该运行吗？')
        .then(() => WorkflowRunApi.stopWorkflowRun(row.id))
        .then(() => {
          this.$modal.msgSuccess('已停止')
          this.loadDetail(row.id)
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
