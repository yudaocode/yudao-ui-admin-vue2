<template>
  <el-dialog
    :title="form.id ? '编辑数据源' : '新增数据源'"
    :visible.sync="visible"
    :close-on-click-modal="!busy"
    :close-on-press-escape="!busy"
    :show-close="!busy"
    width="650px"
    append-to-body
    @closed="clear"
  >
    <el-form
      ref="editor"
      :model="form"
      :disabled="busy"
      label-width="125px"
    >
      <el-form-item
        label="数据源名称"
        prop="name"
        required
      >
        <el-input
          v-model.trim="form.name"
          maxlength="100"
        />
      </el-form-item>
      <el-form-item
        label="数据源编码"
        prop="code"
        required
      >
        <el-input
          v-model.trim="form.code"
          :disabled="!!form.id"
          maxlength="50"
        />
      </el-form-item>
      <el-form-item
        label="类型"
        prop="type"
        required
      >
        <el-select
          v-model="form.type"
          :disabled="!!form.id"
          @change="configure()"
        >
          <el-option
            v-for="item in types"
            :key="item.value"
            :value="item.value"
            :label="item.label"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="描述"><el-input
        v-model="form.description"
        maxlength="255"
      /></el-form-item>
      <el-form-item label="启用">
        <el-switch
          v-model="form.status"
          :active-value="0"
          :inactive-value="1"
        />
      </el-form-item>
      <el-form-item
        v-for="field in fields"
        :key="form.type + field.name"
        :label="field.label"
        :prop="'config.' + field.name"
        :required="field.required"
      >
        <el-select
          v-if="field.options && field.options.length"
          v-model="form.config[field.name]"
        >
          <el-option
            v-for="opt in field.options"
            :key="opt.value"
            :value="opt.value"
            :label="opt.label"
          />
        </el-select>
        <el-input
          v-else
          v-model="form.config[field.name]"
          autocomplete="new-password"
          :type="field.inputType || 'text'"
          :placeholder="
            field.inputType === 'password' && form.id
              ? '口令不回显，请重新输入，留空表示无口令'
              : field.placeholder
          "
        />
      </el-form-item>
      <template v-if="form.type === 'http'">
        <el-form-item label="请求鉴权"><el-switch v-model="form.auth.enabled" /></el-form-item>
        <template v-if="form.auth.enabled">
          <el-form-item
            prop="auth.apiUrl"
            label="鉴权地址"
            required
          >
            <el-input v-model.trim="form.auth.apiUrl" />
          </el-form-item>
          <el-form-item label="请求方法">
            <el-radio-group v-model="form.auth.method">
              <el-radio label="POST">POST</el-radio>
              <el-radio label="GET">GET</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="请求头">
            <el-input
              v-model.trim="form.auth.header"
              type="textarea"
              placeholder="已保存的值不回显，请重新输入"
            />
          </el-form-item>
          <el-form-item label="请求体">
            <el-input
              v-model="form.auth.body"
              type="textarea"
              placeholder="已保存的值不回显，请重新输入"
            />
          </el-form-item>
          <el-form-item
            label="令牌路径"
            prop="auth.tokenPath"
            required
          >
            <el-input v-model.trim="form.auth.tokenPath" />
          </el-form-item>
          <el-form-item
            label="令牌请求头"
            prop="auth.tokenHeader"
            required
          >
            <el-input v-model.trim="form.auth.tokenHeader" />
          </el-form-item>
          <el-form-item label="令牌前缀"><el-input v-model="form.auth.tokenPrefix" /></el-form-item>
        </template>
      </template>
    </el-form>
    <div slot="footer">
      <el-button
        :disabled="busy"
        @click="visible = false"
      >取消</el-button>
      <el-button
        :loading="busy"
        @click="submit(true)"
      >测试连接</el-button>
      <el-button
        type="primary"
        :loading="busy"
        :disabled="!tested"
        @click="submit(false)"
      >保存</el-button>
    </div>
  </el-dialog>
</template>
<script>
import { DataSourceApi as Api } from '@/api/report/ajreport/data-source'
export default {
  name: 'AjDataSourceForm',
  data() {
    return { visible: false, busy: false, definitions: [], form: {}, tested: false }
  },
  computed: {
    types() {
      return this.getDictDatas('report_aj_data_source_type')
    },
    fields() {
      const entry = this.definitions.find((item) => item.type === this.form.type)
      return entry ? entry.fields : []
    }
  },
  watch: {
    'form.config': {
      deep: true,
      handler() {
        this.tested = false
      }
    },
    'form.auth': {
      deep: true,
      handler() {
        this.tested = false
      }
    }
  },
  methods: {
    clear() {
      this.form = {}
      this.tested = false
    },
    async open(type, id) {
      if (this.busy) return
      this.busy = true
      try {
        this.definitions = (await Api.getDataSourceTypeList()).data
        const row = id
          ? (await Api.getDataSource(id)).data
          : { status: 0, type: this.types.length ? this.types[0].value : undefined }
        if (!row || (id && row.version == null)) return this.$message.error('未获取到数据源版本')
        this.form = {
          id: row.id,
          code: row.code,
          name: row.name,
          type: row.type,
          version: row.version,
          status: row.status,
          description: row.description,
          config: {},
          auth: {}
        }
        try {
          this.configure(row.config ? JSON.parse(row.config) : {})
        } catch {
          return this.$message.error('数据源配置格式错误')
        }
        this.visible = true
        this.$nextTick(() => this.$refs.editor.clearValidate())
      } catch (e) {
        this.$message.error(e.message || '加载失败')
      } finally {
        this.busy = false
      }
    },
    configure(saved = {}) {
      const config = {}
      this.fields.forEach((f) => {
        config[f.name] =
          f.inputType === 'password'
            ? ''
            : String(saved[f.name] == null ? f.defaultValue || '' : saved[f.name])
      })
      this.form.config = config
      const auth = saved.auth || {}
      this.form.auth = {
        enabled: !!saved.auth,
        apiUrl: auth.apiUrl || '',
        method: auth.method || 'POST',
        header: '',
        body: '',
        tokenPath: auth.tokenPath || '',
        tokenHeader: auth.tokenHeader || 'Authorization',
        tokenPrefix: auth.tokenPrefix || ''
      }
    },
    async submit(test) {
      if (!(await this.$refs.editor.validate().catch(() => false))) return
      if (!this.definitions.some((item) => item.type === this.form.type)) {
        return this.$message.error('未找到连接字段定义')
      }
      const { auth, ...data } = this.form
      const config = {}
      this.fields.forEach((f) => {
        const value = data.config[f.name]
        config[f.name] = f.inputType === 'password' ? value : value.trim()
      })
      if (auth.enabled && data.type === 'http') {
        config.auth = { ...auth }
        delete config.auth.enabled
      }
      data.config = JSON.stringify(config)
      this.busy = true
      try {
        if (test) {
          this.tested = false
          await Api.testDataSourceConnection({ type: data.type, config: data.config })
          this.tested = true
          return this.$message.success('连接成功')
        }
        if (!this.tested) return
        await (data.id ? Api.updateDataSource : Api.createDataSource)(data)
        this.visible = false
        this.$message.success('保存成功')
        this.$emit('success')
      } catch (error) {
        if (error.message) this.$message.error(error.message)
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
