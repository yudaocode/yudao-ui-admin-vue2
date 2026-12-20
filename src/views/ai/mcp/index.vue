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
        label="关键字"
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
          v-hasPermi="['ai:mcp:create']"
          type="primary"
          plain
          icon="el-icon-plus"
          @click="openForm"
        >
          新增
        </el-button>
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
        width="90"
      />
      <el-table-column
        label="名称"
        prop="name"
        min-width="180"
      />
      <el-table-column
        label="状态"
        prop="status"
        width="100"
      >
        <template slot-scope="{ row }"><dict-tag
          type="common_status"
          :value="row.status"
        /></template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        prop="createTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="130"
        fixed="right"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['ai:mcp:update']"
            type="text"
            size="mini"
            @click="openForm(scope.row)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['ai:mcp:delete']"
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
    <el-dialog
      :title="form.id ? '编辑' : '新增'"
      :visible.sync="formVisible"
      width="520px"
      append-to-body
    >
      <el-form
        ref="resourceForm"
        :model="form"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item
          label="名称"
          prop="name"
        ><el-input
          v-model="form.name"
          maxlength="100"
        /></el-form-item>

        <el-form-item label="传输方式">
          <el-select v-model="form.transport">
            <el-option
              label="HTTP"
              value="http"
            />
            <el-option
              v-if="canStdio"
              label="标准输入输出"
              value="stdio"
            />
          </el-select>
        </el-form-item>
        <el-form-item
          v-if="form.transport === 'http'"
          label="地址"
          required
        >
          <el-input v-model="form.url" />
        </el-form-item>
        <el-form-item
          v-else
          label="MCP 配置"
          required
        >
          <el-input
            v-model="form.config"
            type="textarea"
          />
        </el-form-item>
        <el-form-item label="超时（毫秒）">
          <el-input-number
            v-model="form.requestTimeoutMs"
            :min="1000"
            :max="600000"
          />
        </el-form-item>
        <el-form-item
          v-if="form.transport === 'http'"
          label="请求头"
        >
          <el-input
            v-model="configText"
            type="textarea"
            placeholder="JSON 对象"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="form.status"
            :active-value="0"
            :inactive-value="1"
          />
        </el-form-item>
        <el-form-item
          label="描述"
          prop="description"
        >
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            maxlength="500"
          />
        </el-form-item>
        <el-form-item label="工具授权">
          <el-button
            v-hasPermi="['ai:mcp:update']"
            :loading="testing"
            @click="discover"
          >
            测试连接并获取工具
          </el-button>
          <el-table
            v-if="tools.length && tested === connection"
            :data="tools"
          >
            <el-table-column
              label="工具"
              prop="name"
            />
            <el-table-column label="允许">
              <template slot-scope="{ row }">
                <el-checkbox
                  v-model="allowed"
                  :label="row.name"
                ><span>允许</span></el-checkbox>
              </template>
            </el-table-column>
            <el-table-column label="调用前确认">
              <template slot-scope="{ row }">
                <el-checkbox
                  v-model="confirm"
                  :disabled="!allowed.includes(row.name)"
                  :label="row.name"
                >
                  <span>确认</span>
                </el-checkbox>
              </template>
            </el-table-column>
          </el-table>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button @click="formVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="formLoading"
          @click="submitForm"
        >确定</el-button>
      </span>
    </el-dialog>
  </div>
</template>
<script>
import { checkPermi } from '@/utils/permission'
import { McpApi } from '@/api/ai/mcp'

export default {
  name: 'AiMcp',
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, name: undefined },
      formVisible: false,
      formLoading: false,
      form: { id: undefined, name: '', description: '' },
      configText: '{}',
      allowed: [],
      confirm: [],
      tools: [],
      tested: null,
      testing: false,
      formRules: { name: [{ required: true, message: '名称不能为空', trigger: 'blur' }] }
    }
  },
  computed: {
    canStdio() {
      return checkPermi(['ai:mcp:stdio'])
    },
    connection() {
      return JSON.stringify([this.form.transport, this.form.url, this.form.config, this.configText])
    }
  },
  created() {
    this.getList()
  },
  methods: {
    async openForm(row) {
      this.form = row?.id
        ? (await McpApi.getMcpMy(row.id)).data
        : { name: '', transport: 'http', url: '', config: '', status: 0, description: '' }
      let headers = this.form.headers
      if (this.form.transport !== 'stdio' && this.form.config) {
        try {
          const config = JSON.parse(this.form.config)
          this.$set(this.form, 'url', config.url || this.form.url)
          if (Object.keys(config.headers || {}).length) headers = config.headers
        } catch {
          return this.$message.error('连接配置格式错误')
        }
      }
      this.configText = JSON.stringify(headers || {}, null, 2)

      this.tools = this.form.toolSchemas || []
      this.allowed = this.form.allowedTools || []
      this.confirm = this.form.confirmTools || []
      this.tested = row?.id ? this.connection : null
      this.formVisible = true
      this.$nextTick(() => this.$refs.resourceForm && this.$refs.resourceForm.clearValidate())
    },
    payload() {
      const { id, name, transport, url, status, description, requestTimeoutMs } = this.form
      const local = transport === 'stdio'
      if (local && !this.canStdio) {
        this.$message.warning('无本地进程权限')
        return
      }
      try {
        const headers = local ? {} : JSON.parse(this.configText || '{}')
        const config = local ? JSON.parse(this.form.config || '{}') : { url, headers }
        if (
          !headers ||
          Array.isArray(headers) ||
          typeof headers !== 'object' ||
          (local ? !config.command?.trim() : !url?.trim())
        ) {
          throw new Error()
        }
        const allowedTools = this.tested === this.connection ? this.allowed : []
        return {
          id,
          name,
          transport,
          status,
          description,
          requestTimeoutMs,
          url: local ? undefined : url,
          headers,
          config: JSON.stringify({ ...config, transport }),
          allowedTools,
          confirmTools: this.confirm.filter((t) => allowedTools.includes(t))
        }
      } catch {
        this.$message.warning('请检查连接地址、请求头或本地进程 JSON 配置')
      }
    },
    async discover() {
      const data = this.payload()
      if (!data) return
      const form = this.form
      const key = this.connection
      this.tested = null
      this.allowed = []
      this.confirm = []
      this.tools = []
      this.testing = true
      try {
        const { data: result } = await McpApi.testMcp(data)
        if (form !== this.form || key !== this.connection) return
        if (!result.connectable) return this.$message.error(result.message || '连接失败')
        this.tools = result.tools || []
        this.allowed = data.allowedTools.filter((name) => this.tools.some((t) => t.name === name))
        this.confirm = data.confirmTools.filter((name) => this.allowed.includes(name))
        this.tested = key
        this.$message.success('连接成功')
      } finally {
        this.testing = false
      }
    },
    submitForm() {
      this.$refs.resourceForm.validate((valid) => {
        if (!valid) return
        const data = this.payload()
        if (!data) return
        if (this.testing || this.tested !== this.connection) return this.$message.warning('请先测试连接')
        if (!this.form.id && !data.allowedTools?.length) return this.$message.warning('请至少选择一个工具')
        this.formLoading = true
        const action = this.form.id ? McpApi.updateMcpMy : McpApi.createMcpMy
        action(data)
          .then(() => {
            this.$modal.msgSuccess('保存成功')
            this.formVisible = false
            this.getList()
          })
          .finally(() => {
            this.formLoading = false
          })
      })
    },
    getList() {
      this.loading = true
      return McpApi.getMcpMyPage(this.queryParams)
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
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该数据吗？')
        .then(() => McpApi.deleteMcpMy(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
