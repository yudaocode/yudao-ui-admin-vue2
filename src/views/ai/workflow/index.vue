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
        label="流程名称"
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
          v-if="scope === 'my'"
          v-hasPermi="['ai:workflow:create']"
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
          v-if="scope === 'my'"
          @click="$router.push({ name: 'AiWorkflowMarket' })"
        >
          工作流广场
        </el-button>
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
      :show-overflow-tooltip="true"
    >
      <el-table-column
        label="编号"
        prop="id"
        min-width="175"
        show-overflow-tooltip
      />
      <el-table-column
        label="名称"
        prop="name"
        min-width="180"
      />

      <el-table-column
        label="标识"
        prop="code"
        min-width="120"
      />
      <el-table-column
        label="创建人"
        prop="userNickname"
        min-width="100"
      />
      <el-table-column
        label="版本"
        width="100"
      >
        <template slot-scope="{ row }">{{ row.version ? 'V' + row.version : '未发布' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="390"
        fixed="right"
      >
        <template slot-scope="{ row }">
          <template v-if="scope === 'my'">
            <el-button
              v-hasPermi="['ai:workflow:update']"
              type="text"
              @click="openForm('update', row.id)"
            >
              编辑
            </el-button>
            <el-button
              v-hasPermi="['ai:workflow:update']"
              type="text"
              @click="publish(row)"
            >发布</el-button>
            <el-button
              v-hasPermi="['ai:workflow:delete']"
              type="text"
              @click="handleDelete(row.id)"
            >
              删除
            </el-button>
          </template>
          <template v-if="scope !== 'manager'">
            <el-button
              v-hasPermi="['ai:workflow:create']"
              type="text"
              @click="openForm('copy', row.id)"
            >
              复制
            </el-button>
            <el-button
              v-if="row.version && row.status === 0"
              v-hasPermi="['ai:workflow:test']"
              type="text"
              @click="run(row)"
            >
              运行
            </el-button>
          </template>
          <template v-if="scope !== 'market'">
            <el-button
              v-hasPermi="['ai:workflow:query']"
              type="text"
              @click="versionsOf(row)"
            >
              历史版本
            </el-button>
            <el-button
              v-hasPermi="['ai:workflow:query']"
              type="text"
              @click="records(row.id)"
            >
              运行记录
            </el-button>
            <el-button
              v-if="row.version && (scope === 'my' || row.publicStatus)"
              v-hasPermi="['ai:workflow:update']"
              type="text"
              @click="toggle(row)"
            >
              {{ row.publicStatus ? '下架' : '公开' }}
            </el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>
    <el-dialog
      title="历史版本"
      :visible.sync="visible"
      append-to-body
    >
      <el-table :data="versions">
        <el-table-column
          label="版本"
          prop="version"
        />
        <el-table-column
          label="发布说明"
          prop="remark"
        />
        <el-table-column
          label="发布人"
          prop="creatorNickname"
        />
        <el-table-column label="操作">
          <template slot-scope="{ row }">
            <el-button
              type="text"
              @click="snapshot = row.graph"
            >查看</el-button>
            <el-button
              v-if="scope === 'my'"
              v-hasPermi="['ai:workflow:update']"
              type="text"
              @click="restore(row)"
            >
              恢复
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <pre style="white-space: pre-wrap; overflow-wrap: anywhere">{{ snapshot }}</pre>
    </el-dialog>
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
import {
  getWorkflowPage,
  deleteWorkflow,
  getWorkflow,
  validateWorkflow,
  publishWorkflow,
  getWorkflowVersions,
  getWorkflowVersionGraph,
  restoreWorkflowVersion,
  updateWorkflowPublicStatus
} from '@/api/ai/workflow'
import { WorkflowRunApi } from '@/api/ai/workflow/run'
export default {
  name: 'AiWorkflow',
  props: { scope: { type: String, default: 'my' }},
  data() {
    return {
      loading: false,
      visible: false,
      versions: [],
      snapshot: '',
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, name: undefined }
    }
  },
  deactivated() {
    this.needsRefresh = true
  },
  activated() {
    if (this.needsRefresh) {
      this.needsRefresh = false
      this.getList()
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      return getWorkflowPage(this.queryParams, this.scope)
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
    openForm(type, id) {
      this.$router.push(
        id ? { name: 'AiWorkflowUpdate', params: { type, id }} : { name: 'AiWorkflowCreate' }
      )
    },
    records(workflowId) {
      this.$router.push({ name: 'AiWorkflowRecords', query: { workflowId }})
    },
    async run(row) {
      const { data } = await getWorkflowVersionGraph(row.id)
      if (!data) return this.$message.warning('尚未发布工作流')
      let start
      try {
        start = JSON.parse(data).nodes.find((item) => item.type === 'start')
      } catch {
        return this.$message.warning('工作流定义格式错误')
      }
      if (!start) return this.$message.warning('缺少开始节点')
      const fields = (start?.data?.config?.parameters || []).filter((item) => item?.name?.trim())
      const input = await this.$prompt('请输入运行参数（JSON 对象）', '运行工作流', {
        inputType: 'textarea',
        inputValue: JSON.stringify(Object.fromEntries(fields.map((field) => [field.name.trim(), ''])))
      }).catch(() => null)
      if (!input) return
      let inputs
      try {
        inputs = JSON.parse(input.value)
      } catch (e) {
        return this.$message.warning('参数不是有效 JSON')
      }
      if (!inputs || typeof inputs !== 'object' || Array.isArray(inputs)) {
        return this.$message.warning('请输入 JSON 对象')
      }
      if (fields.some((field) => field.required && !String(inputs[field.name.trim()] ?? '').trim())) {
        return this.$message.warning('必填参数不能为空')
      }
      await WorkflowRunApi.createWorkflowRun({ workflowId: row.id, inputs })
      this.records(row.id)
    },
    async publish(row) {
      const { data } = await getWorkflow(row.id)
      const { data: check } = await validateWorkflow({ graph: data.graph })
      if (!check.valid) return this.$message.warning(check.errors.map((e) => e.message).join('；'))
      const input = await this.$prompt('请输入发布说明', '发布工作流').catch(() => null)
      if (!input) return
      await publishWorkflow({ id: row.id, remark: input.value || '' })
      this.getList()
    },
    async toggle(row) {
      if (
        !(await this.$modal
          .confirm(row.publicStatus ? '确认从广场下架？' : '确认公开到广场？')
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      await updateWorkflowPublicStatus(row.id, !row.publicStatus)
      this.getList()
    },
    async versionsOf(row) {
      const { data } = await getWorkflowVersions(row.id)
      this.versions = data || []
      this.snapshot = ''
      this.visible = true
    },
    async restore(row) {
      if (
        !(await this.$modal
          .confirm('确认使用此版本覆盖当前草稿？')
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      await restoreWorkflowVersion(row.id)
      this.visible = false
      this.getList()
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该数据吗？')
        .then(() => deleteWorkflow(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
