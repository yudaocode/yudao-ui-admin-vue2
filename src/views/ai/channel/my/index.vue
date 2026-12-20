<template>
  <div class="app-container">
    <el-form
      inline
      @submit.native.prevent="search"
    >
      <el-form-item label="渠道名称"><el-input
        v-model="query.name"
        clearable
      /></el-form-item>
      <el-form-item label="类型">
        <el-select
          v-model="query.type"
          clearable
        >
          <el-option
            v-for="(item, i) in types"
            :key="item"
            :label="item"
            :value="i + 1"
          />
        </el-select>
      </el-form-item>
      <el-button
        type="primary"
        native-type="submit"
      >搜索</el-button>
      <el-button @click="resetSearch">重置</el-button>
      <el-button
        v-if="!manager"
        v-hasPermi="['ai:channel:create']"
        @click="open()"
      >新增渠道</el-button>
    </el-form>
    <el-table
      v-loading="loading"
      :data="rows"
    >
      <el-table-column
        label="渠道名称"
        prop="name"
      />
      <el-table-column label="类型">
        <template slot-scope="{ row }">{{ types[row.type - 1] }}</template>
      </el-table-column>
      <el-table-column
        v-if="manager"
        label="所属用户"
        prop="userNickname"
      />
      <el-table-column
        label="备注"
        prop="remark"
      />
      <el-table-column label="状态">
        <template slot-scope="{ row }">{{ row.status === 0 ? '启用' : '停用' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="260"
      >
        <template slot-scope="{ row }">
          <el-button
            v-hasPermi="[manager ? 'ai:channel:manage' : 'ai:channel:update']"
            type="text"
            @click="change(row)"
          >
            {{ row.status === 0 ? '停用' : '启用' }}
          </el-button>
          <template v-if="!manager">
            <el-button
              v-hasPermi="['ai:channel:update']"
              type="text"
              @click="open(row.id)"
            >编辑</el-button>
            <el-button
              v-hasPermi="['ai:channel:update']"
              type="text"
              @click="check(row.id)"
            >
              检测连接
            </el-button>
            <el-button
              v-hasPermi="['ai:channel:delete']"
              type="text"
              @click="change(row, true)"
            >
              删除
            </el-button>
          </template>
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
      v-if="!manager"
      :title="form.id ? '编辑渠道' : '新增渠道'"
      :visible.sync="visible"
      width="580px"
      append-to-body
      @closed="form = { config: {} }"
    >
      <el-form
        ref="editor"
        :model="form"
        label-width="125px"
      >
        <el-form-item
          label="名称"
          prop="name"
          required
        ><el-input v-model.trim="form.name" /></el-form-item>
        <el-form-item label="渠道类型">
          <el-select
            v-model="form.type"
            :disabled="!!form.id"
            @change="resetConfig"
          >
            <el-option
              v-for="(item, i) in types"
              :key="item"
              :value="i + 1"
              :label="item"
            />
          </el-select>
        </el-form-item>
        <template v-if="form.type === 4">
          <el-form-item
            label="SMTP 主机"
            prop="config.host"
            required
          >
            <el-input v-model.trim="form.config.host" />
          </el-form-item>
          <el-form-item
            label="SMTP 端口"
            prop="config.port"
            required
          >
            <el-input-number
              v-model="form.config.port"
              :min="1"
              :max="65535"
              :precision="0"
            />
            <el-checkbox v-model="form.config.sslEnable">开启 SSL</el-checkbox>
          </el-form-item>
          <el-form-item
            label="SMTP 账号"
            prop="config.username"
            required
          >
            <el-input v-model.trim="form.config.username" />
          </el-form-item>
          <el-form-item
            label="SMTP 密码"
            prop="config.password"
            required
          >
            <el-input
              v-model="form.config.password"
              type="password"
              autocomplete="new-password"
            />
          </el-form-item>
          <el-form-item
            label="发件人邮箱"
            prop="config.from"
            :rules="[{ type: 'email', message: '邮箱格式不正确' }]"
          >
            <el-input v-model.trim="form.config.from" />
          </el-form-item>
          <el-form-item
            label="收件人邮箱"
            prop="config.receivers"
            :rules="[
              {
                type: 'array',
                required: true,
                defaultField: { type: 'email' },
                message: '请输入有效的收件人邮箱'
              }
            ]"
          >
            <el-select
              v-model="form.config.receivers"
              allow-create
              filterable
              default-first-option
              multiple
            />
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item
            label="Webhook 地址"
            prop="config.webhookUrl"
            required
          >
            <el-input v-model.trim="form.config.webhookUrl" />
          </el-form-item>
          <el-form-item
            v-if="form.type < 3"
            label="加签密钥"
          >
            <el-input
              v-model="form.config.secret"
              type="password"
              autocomplete="new-password"
            />
          </el-form-item>
        </template>
        <el-form-item label="备注"><el-input
          v-model="form.remark"
          type="textarea"
        /></el-form-item>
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
          :loading="busy"
          @click="submit(true)"
        >测试连接</el-button>
        <el-button
          type="primary"
          :loading="busy"
          @click="submit(false)"
        >保存</el-button>
      </div>
    </el-dialog>
  </div>
</template>
<script>
import * as Api from '@/api/ai/channel'
export default {
  name: 'AiChannelMy',
  props: { manager: Boolean },
  data() {
    return {
      types: ['飞书', '钉钉', '企业微信', '邮件'],
      query: { pageNo: 1, pageSize: 10, name: undefined, type: undefined },
      rows: [],
      total: 0,
      loading: false,
      busy: false,
      visible: false,
      form: { config: {}}
    }
  },
  created() {
    this.load()
  },
  methods: {
    resetSearch() {
      this.query.name = undefined
      this.query.type = undefined
      this.search()
    },
    search() {
      this.query.pageNo = 1
      this.load()
    },
    async load() {
      this.loading = true
      try {
        const { data } = await (this.manager ? Api.getChannelPage : Api.getChannelMyPage)(this.query)
        this.rows = data?.list || []
        this.total = data?.total || 0
      } finally {
        this.loading = false
      }
    },
    resetConfig() {
      this.form.config = this.form.type === 4 ? { port: 465, sslEnable: true, receivers: [] } : {}
      this.$nextTick(() => this.$refs.editor.clearValidate())
    },
    async open(id) {
      const row = id ? (await Api.getChannelMy(id)).data : { type: 1, status: 0 }
      if (!row) return this.$message.error('渠道不存在')
      this.form = {
        id,
        name: row.name,
        type: row.type,
        config: { ...row.config },
        status: row.status,
        remark: row.remark
      }
      this.visible = true
      this.$nextTick(() => this.$refs.editor.clearValidate())
    },
    async change(row, remove = false) {
      if (
        !(await this.$confirm(
          '确认' + (remove ? '删除' : row.status === 0 ? '停用' : '启用') + '该渠道吗？'
        ).catch(() => false))
      ) {
        return
      }
      if (remove) await Api.deleteChannelMy(row.id)
      else {
        await (this.manager ? Api.updateChannelStatus : Api.updateChannelStatusMy)(
          row.id,
          row.status === 0 ? 1 : 0
        )
      }
      this.load()
    },
    async check(id) {
      const { data } = id ? await Api.checkChannelMy(id) : await Api.testChannel(this.form)
      this.$message({
        type: data?.success ? 'success' : 'error',
        message: data?.message || (data?.success ? '连接成功' : '连接失败')
      })
    },
    async submit(test) {
      if (!(await this.$refs.editor.validate().catch(() => false))) return
      this.busy = true
      try {
        if (test) return await this.check()
        await (this.form.id ? Api.updateChannelMy : Api.createChannelMy)(this.form)
        this.visible = false
        this.$message.success('保存成功')
        this.load()
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
