<template>
  <div class="app-container">
    <el-tabs v-model="tab">
      <el-tab-pane
        label="沙箱配置"
        name="config"
      />
      <el-tab-pane
        label="沙箱实例"
        name="instance"
      />
    </el-tabs>
    <instance-list v-if="tab === 'instance'" />
    <template v-else>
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
            v-hasPermi="['ai:sandbox:create']"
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
              v-hasPermi="['ai:sandbox:query']"
              type="text"
              @click="showDetail(scope.row)"
            >
              详情
            </el-button>
            <el-button
              v-hasPermi="['ai:sandbox:update']"
              type="text"
              size="mini"
              @click="openForm(scope.row)"
            >
              编辑
            </el-button>
            <el-button
              v-hasPermi="['ai:sandbox:delete']"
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
          >
            <el-input
              v-model="form.name"
              maxlength="100"
            />
          </el-form-item>
          <el-form-item label="执行后端">
            <el-select
              v-model="form.backendType"
              :disabled="!!form.id"
              @change="configText = '{}'"
            >
              <el-option
                label="Docker"
                :value="10"
              />
              <el-option
                label="远程 Runner"
                :value="2"
              />
              <el-option
                label="本机 Runner"
                :value="1"
              />
            </el-select>
          </el-form-item>
          <el-form-item
            label="工作目录"
            required
          ><el-input v-model="form.workspaceRoot" /></el-form-item>
          <el-form-item
            v-if="form.backendType === 10"
            label="闲置回收（秒）"
          >
            <el-input-number
              v-model="form.idleTimeoutSeconds"
              :min="1"
            />
          </el-form-item>
          <el-form-item
            v-if="form.backendType !== 1"
            label="后端配置"
          >
            <el-input
              v-model="configText"
              type="textarea"
              :rows="5"
              :placeholder="
                form.backendType === 10
                  ? 'JSON 对象，需指定 image'
                  : 'JSON 对象，需指定 host、username、authType、认证信息和 hostKeyFingerprint'
              "
            />
            <div
              v-if="form.backendType === 2"
              class="el-form-item__tip"
            >
              支持 Linux（bash）和 Windows（OpenSSH 服务端、PowerShell 5.1）。建议使用专用的非管理员账号，
              填写主机域名或 IP，并向管理员核对 SSH 主机公钥的 SHA256 指纹。
            </div>
          </el-form-item>
          <el-form-item label="授权用户">
            <el-select
              v-model="form.userIds"
              multiple
              filterable
            >
              <el-option
                v-for="user in users"
                :key="user.id"
                :label="user.nickname"
                :value="user.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="允许工具">
            <el-checkbox v-model="form.readEnabled">读取</el-checkbox>
            <el-checkbox v-model="form.writeEnabled">写入</el-checkbox>
            <el-checkbox v-model="form.shellEnabled">命令执行</el-checkbox>
          </el-form-item>
          <el-form-item
            v-if="form.shellEnabled"
            label="允许命令"
          >
            <el-select
              v-model="form.allowedShellCommands"
              multiple
              filterable
              allow-create
              placeholder="留空不限制"
            />
          </el-form-item>
          <el-form-item label="状态">
            <el-switch
              v-model="form.status"
              :active-value="0"
              :inactive-value="1"
            />
          </el-form-item>
        </el-form>
        <span slot="footer">
          <el-button @click="formVisible = false">取消</el-button>
          <el-button
            :loading="formLoading"
            @click="submitForm(true)"
          >测试连接</el-button>
          <el-button
            type="primary"
            :loading="formLoading"
            @click="submitForm(false)"
          >确定</el-button>
        </span>
      </el-dialog>
      <el-dialog
        :visible.sync="detailVisible"
        title="详情"
        append-to-body
        width="550px"
      >
        <el-descriptions
          :column="1"
          border
        >
          <el-descriptions-item label="名称">{{ detail.name }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            {{ detail.status === 0 ? '开启' : '关闭' }}
          </el-descriptions-item>
          <el-descriptions-item label="执行后端">
            {{ { 1: '本机 Runner', 2: '远程 Runner', 10: 'Docker' }[detail.backendType] || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ parseTime(detail.createTime) }}</el-descriptions-item>
        </el-descriptions>
      </el-dialog>
    </template>
  </div>
</template>
<script>
import { getSimpleUserList } from '@/api/system/user'
import InstanceList from './instance/index.vue'
import { SandboxApi } from '@/api/ai/sandbox'
export default {
  name: 'AiSandbox',
  components: { InstanceList },
  data() {
    return {
      detailVisible: false,
      detail: {},
      tab: 'config',
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, name: undefined },
      formVisible: false,
      formLoading: false,
      form: { id: undefined, name: '', description: '' },
      users: [],
      configText: '{}',
      formRules: { name: [{ required: true, message: '名称不能为空', trigger: 'blur' }] }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    async showDetail(row) {
      const { data } = await SandboxApi.getSandboxConfig(row.id)
      if (!data) return
      this.detail = data
      this.detailVisible = true
    },
    async openForm(row) {
      const form = row?.id
        ? (await SandboxApi.getSandboxConfig(row.id)).data
        : {
          name: '',
          backendType: 10,
          idleTimeoutSeconds: 1200,
          status: 1,
          workspaceRoot: '',
          userIds: [],
          allowedShellCommands: [],
          readEnabled: false,
          writeEnabled: false,
          shellEnabled: false
        }
      if (!form) return this.$message.warning('配置不存在')
      this.form = form
      this.configText = JSON.stringify(this.form.backendConfig || {}, null, 2)
      this.users = (await getSimpleUserList()).data || []
      this.formVisible = true
      this.$nextTick(() => this.$refs.resourceForm && this.$refs.resourceForm.clearValidate())
    },
    submitForm(test = false) {
      this.$refs.resourceForm.validate((valid) => {
        if (!valid) return
        if (test !== true && this.form.status === 0 && !this.form.userIds?.length) {
          return this.$message.warning('开启前请至少选择一个可用用户')
        }
        let config
        try {
          config = JSON.parse(this.configText || '{}')
          if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error()
        } catch {
          return this.$message.warning('配置必须是 JSON 对象')
        }
        if (this.form.backendType === 2) {
          if (
            !config.host ||
            !config.username ||
            !config.hostKeyFingerprint ||
            !['password', 'privateKey'].includes(config.authType) ||
            !config[config.authType]
          ) {
            return this.$message.warning('请完善主机、用户、认证方式、凭据和主机指纹')
          }
          const saved = this.form.backendConfig
          const changed =
            saved &&
            ['host', 'port', 'username', 'authType', 'hostKeyFingerprint'].some(
              (key) => saved[key] !== config[key]
            )
          if (changed && saved[config.authType] === config[config.authType]) {
            return this.$message.warning('连接目标已变更，请更新认证凭据')
          }
          delete config[config.authType === 'password' ? 'privateKey' : 'password']
        }
        if (
          !this.form.workspaceRoot ||
          (this.form.backendType === 10 && (!config.image || !this.form.idleTimeoutSeconds))
        ) {
          return this.$message.warning('请完善工作目录和后端配置')
        }
        this.formLoading = true
        if (test === true) {
          return SandboxApi.testSandboxConfig({ ...this.form, backendConfig: config })
            .then(({ data }) => {
              if (data?.success) this.$message.success(data?.message || '连接成功')
              else this.$message.error(data?.message || '连接失败')
            })
            .finally(() => {
              this.formLoading = false
            })
        }
        const action = this.form.id ? SandboxApi.updateSandboxConfig : SandboxApi.createSandboxConfig
        action({ ...this.form, backendConfig: config })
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
      return SandboxApi.getSandboxConfigPage(this.queryParams)
        .then((res) => {
          const data = res.data || {}
          this.list = data?.list || data?.records || []
          this.total = data?.total || 0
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
        .then(() => SandboxApi.deleteSandboxConfig(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
