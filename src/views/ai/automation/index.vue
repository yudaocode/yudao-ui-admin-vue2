<template>
  <div class="app-container">
    <el-form
      inline
      :model="query"
      @submit.native.prevent="search"
    >
      <el-form-item label="任务名称"><el-input
        v-model="query.name"
        clearable
      /></el-form-item>
      <el-form-item label="执行对象">
        <el-select
          v-model="query.targetType"
          clearable
        >
          <el-option
            label="Agent"
            :value="1"
          />
          <el-option
            label="工作流"
            :value="2"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select
          v-model="query.status"
          clearable
        >
          <el-option
            label="启用"
            :value="0"
          />
          <el-option
            label="暂停"
            :value="1"
          />
        </el-select>
      </el-form-item>
      <el-button
        native-type="submit"
        type="primary"
      >搜索</el-button>
      <el-button @click="resetSearch">重置</el-button>
      <el-button
        v-hasPermi="['ai:automation:create']"
        @click="open()"
      >新增任务</el-button>
    </el-form>
    <el-table
      v-loading="loading"
      :data="rows"
    >
      <el-table-column
        label="任务名称"
        prop="name"
      />
      <el-table-column label="执行对象">
        <template slot-scope="{ row }">
          {{ row.targetType === 1 ? 'Agent' : '工作流' }} · {{ row.targetName || '已删除' }}
        </template>
      </el-table-column>
      <el-table-column
        label="Cron 表达式"
        prop="cronExpression"
      />
      <el-table-column
        label="通知渠道"
        prop="notifyChannelName"
      />
      <el-table-column label="上次执行">
        <template slot-scope="{ row }">
          {{ parseTime(row.lastExecuteTime) }} {{ states[row.lastExecuteStatus] }}
        </template>
      </el-table-column>
      <el-table-column label="下次执行">
        <template slot-scope="{ row }">{{ parseTime(row.nextExecuteTime) }}</template>
      </el-table-column>
      <el-table-column
        label="状态"
        width="85"
      >
        <template slot-scope="{ row }">{{ row.status === 0 ? '启用' : '暂停' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="285"
      >
        <template slot-scope="{ row }">
          <el-button
            v-hasPermi="['ai:automation:update']"
            type="text"
            @click="open(row.id)"
          >编辑</el-button>
          <el-button
            v-hasPermi="['ai:automation:update']"
            type="text"
            @click="change(row, 'status')"
          >
            {{ row.status === 0 ? '暂停' : '启用' }}
          </el-button>
          <el-button
            v-hasPermi="['ai:automation:execute']"
            type="text"
            :disabled="busy"
            @click="change(row, 'execute')"
          >
            立即执行
          </el-button>
          <el-button
            v-hasPermi="['ai:automation:query']"
            type="text"
            @click="logs(row.id)"
          >
            执行记录
          </el-button>
          <el-button
            v-hasPermi="['ai:automation:delete']"
            type="text"
            @click="change(row, 'delete')"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <pagination
      :total="total"
      :page.sync="query.pageNo"
      :limit.sync="query.pageSize"
      @pagination="load"
    />
    <el-dialog
      :visible.sync="visible"
      :title="form.id ? '编辑任务' : '新增任务'"
      width="560px"
      append-to-body
    >
      <el-form
        ref="editor"
        :model="form"
        label-width="115px"
      >
        <el-form-item
          label="任务名称"
          prop="name"
          required
        >
          <el-input v-model.trim="form.name" />
        </el-form-item>
        <el-form-item label="描述"><el-input
          v-model="form.description"
          type="textarea"
        /></el-form-item>
        <el-form-item label="执行对象">
          <el-radio-group
            v-model="form.targetType"
            @change="
              form.targetId = undefined
              form.inputPayload = ''
            "
          >
            <el-radio :label="1">Agent</el-radio>
            <el-radio :label="2">工作流</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          label="执行目标"
          prop="targetId"
          required
        >
          <el-select
            v-model="form.targetId"
            filterable
          >
            <el-option
              v-for="item in targets"
              :key="item.id"
              :value="item.id"
              :label="item.name"
            />
          </el-select>
        </el-form-item>
        <el-form-item
          label="输入内容"
          prop="inputPayload"
          :rules="[{ validator: validatePayload }]"
        >
          <el-input
            v-model="form.inputPayload"
            type="textarea"
            :placeholder="
              form.targetType === 1 ? '发送给 Agent 的消息' : '开始节点参数，可留空或填写 JSON 对象'
            "
          />
        </el-form-item>
        <el-form-item
          label="Cron 表达式"
          prop="cronExpression"
          required
        >
          <el-input v-model.trim="form.cronExpression" />
        </el-form-item>
        <el-form-item label="通知渠道">
          <el-select
            v-model="form.notifyChannelId"
            clearable
            filterable
            @clear="form.notifyChannelId = undefined"
          >
            <el-option
              v-for="item in channels"
              :key="item.id"
              :value="item.id"
              :label="item.name"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="启用">
          <el-switch
            v-model="form.status"
            :active-value="0"
            :inactive-value="1"
          />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="visible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="busy"
          @click="save"
        >保存</el-button>
      </div>
    </el-dialog>
    <el-dialog
      title="执行记录"
      :visible.sync="showLogs"
      width="75%"
      append-to-body
    >
      <el-table :data="history">
        <el-table-column label="执行时间">
          <template slot-scope="{ row }">{{ parseTime(row.startTime) }}</template>
        </el-table-column>
        <el-table-column
          label="耗时 (ms)"
          prop="durationMs"
        />
        <el-table-column label="状态">
          <template slot-scope="{ row }">{{ states[row.status] }}</template>
        </el-table-column>
        <el-table-column label="执行结果">
          <template slot-scope="{ row }">{{ row.errorMessage || row.outputSummary }}</template>
        </el-table-column>
        <el-table-column label="操作">
          <template slot-scope="{ row }">
            <el-button
              type="text"
              @click="detail(row.id)"
            >详情</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination
        :total="logTotal"
        :page.sync="logQuery.pageNo"
        :limit.sync="logQuery.pageSize"
        @pagination="logs()"
      />
    </el-dialog>
  </div>
</template>
<script>
import * as Api from '@/api/ai/automation'
import { AgentApi } from '@/api/ai/agent'
import { getSimpleWorkflowList } from '@/api/ai/workflow'
import { getSimpleChannelList } from '@/api/ai/channel'
export default {
  name: 'AiAutomation',
  data() {
    return {
      query: { pageNo: 1, pageSize: 10, name: undefined, targetType: undefined, status: undefined },
      rows: [],
      total: 0,
      loading: false,
      busy: false,
      visible: false,
      form: {},
      agents: [],
      workflows: [],
      channels: [],
      states: { 0: '执行中', 20: '成功', 30: '失败' },
      showLogs: false,
      logQuery: { pageNo: 1, pageSize: 10 },
      history: [],
      logTotal: 0
    }
  },
  computed: {
    targets() {
      return this.form.targetType === 1 ? this.agents : this.workflows
    }
  },
  created() {
    this.load()
  },
  methods: {
    resetSearch() {
      this.query.name = undefined
      this.query.targetType = undefined
      this.query.status = undefined
      this.search()
    },
    search() {
      this.query.pageNo = 1
      this.load()
    },
    async load() {
      this.loading = true
      try {
        const { data } = await Api.getAutomationPage(this.query)
        this.rows = data?.list || []
        this.total = data?.total || 0
      } finally {
        this.loading = false
      }
    },
    async open(id) {
      const form = {
        id,
        name: '',
        description: '',
        targetType: 1,
        targetId: undefined,
        inputPayload: '',
        notifyChannelId: undefined,
        cronExpression: '0 0 9 * * ?',
        status: 0
      }
      if (id) {
        const { data } = await Api.getAutomation(id)
        if (!data) return this.$message.error('任务不存在')
        Object.keys(form).forEach((key) => {
          form[key] = data[key]
        })
      }
      this.form = form
      this.visible = true
      this.$nextTick(() => this.$refs.editor.clearValidate())
      this.agents = []
      this.workflows = []
      this.channels = []
      await Promise.all([
        AgentApi.getAgentSimpleList().then((res) => {
          this.agents = res.data || []
        }),
        getSimpleWorkflowList().then((res) => {
          this.workflows = res.data || []
        }),
        getSimpleChannelList().then((res) => {
          this.channels = res.data || []
        })
      ])
    },
    validatePayload(rule, value, done) {
      const text = (value || '').trim()
      if (this.form.targetType === 1) return done(text ? undefined : new Error('请输入消息'))
      if (!text) return done()
      let parsed
      try {
        parsed = JSON.parse(text)
      } catch {
        return done(new Error('请输入 JSON 对象'))
      }
      done(
        parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? undefined
          : new Error('请输入 JSON 对象')
      )
    },
    async save() {
      if (!(await this.$refs.editor.validate().catch(() => false))) return
      this.busy = true
      try {
        await (this.form.id ? Api.updateAutomation : Api.createAutomation)(this.form)
        this.visible = false
        this.$message.success('保存成功')
        await this.load()
      } finally {
        this.busy = false
      }
    },
    async change(row, action) {
      const label = { status: row.status === 0 ? '暂停' : '启用', execute: '立即执行', delete: '删除' }[
        action
      ]
      if (!(await this.$confirm('确认' + label + '该任务吗？').catch(() => false))) return
      this.busy = true
      try {
        if (action === 'status') await Api.updateAutomationStatus(row.id, row.status === 0 ? 1 : 0)
        if (action === 'delete') await Api.deleteAutomation(row.id)
        if (action === 'execute') await Api.executeAutomation(row.id)
        this.$message.success('操作成功')
        await this.load()
      } finally {
        this.busy = false
      }
    },
    async logs(id) {
      if (id) {
        this.logQuery.automationId = id
        this.logQuery.pageNo = 1
      }
      const { data } = await Api.getAutomationLogPage(this.logQuery)
      this.history = data?.list || []
      this.logTotal = data?.total || 0
      this.showLogs = true
    },
    async detail(id) {
      const { data } = await Api.getAutomationLog(id)
      if (data) this.$alert(data.errorMessage || data.outputSummary || '暂无结果', this.states[data.status])
    }
  }
}
</script>
