<template>
  <el-dialog
    :title="form.id ? '编辑工具' : '新增工具'"
    :visible.sync="visible"
    width="750px"
    append-to-body
  >
    <el-form
      ref="form"
      :model="form"
      label-width="120px"
      :disabled="saving"
    >
      <el-form-item
        label="工具名称"
        prop="name"
        :rules="required"
      >
        <el-input v-model.trim="form.name" />
      </el-form-item>
      <el-form-item
        label="工具标识"
        prop="code"
        :rules="[
          {
            required: true,
            pattern: /^[a-zA-Z][a-zA-Z0-9_]{0,63}$/,
            message: '请以字母开头，仅使用字母、数字和下划线，最多 64 字符'
          }
        ]"
      >
        <el-input v-model.trim="form.code" />
      </el-form-item>
      <el-form-item
        label="描述"
        prop="description"
        :rules="required"
      >
        <el-input
          v-model.trim="form.description"
          type="textarea"
        />
      </el-form-item>
      <el-form-item label="分类"><el-input v-model.trim="form.category" /></el-form-item>
      <el-form-item
        label="版本号"
        prop="version"
        :rules="[{ pattern: /^\d+\.\d+\.\d+$/, message: '格式如 1.0.0' }]"
      >
        <el-input
          v-model.trim="form.version"
          maxlength="32"
        />
      </el-form-item>
      <el-form-item label="类型">
        <el-radio-group v-model="form.type">
          <el-radio :label="1">Spring Bean</el-radio>
          <el-radio :label="2">Groovy</el-radio>
          <el-radio :label="3">JavaScript</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        v-if="form.type === 1"
        key="bean"
        label="Bean 名称"
        prop="beanName"
        :rules="required"
      >
        <el-select
          v-model="form.beanName"
          filterable
        >
          <el-option
            v-for="name in beans"
            :key="name"
            :label="name"
            :value="name"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        v-else
        key="script"
        label="脚本代码"
        prop="scriptCode"
        :rules="required"
      >
        <el-input
          v-model="form.scriptCode"
          type="textarea"
          :rows="8"
        />
      </el-form-item>
      <el-form-item
        label="入参 Schema"
        prop="inputSchema"
        :rules="schemaRules"
      >
        <el-input
          v-model="form.inputSchema"
          type="textarea"
        />
      </el-form-item>
      <el-form-item
        label="出参 Schema"
        prop="outputSchema"
        :rules="schemaRules"
      >
        <el-input
          v-model="form.outputSchema"
          type="textarea"
        />
      </el-form-item>
      <el-form-item label="调用前确认"><el-switch v-model="form.needConfirm" /></el-form-item>
      <el-form-item label="状态">
        <el-radio-group v-model="form.status">
          <el-radio :label="0">开启</el-radio>
          <el-radio :label="1">关闭</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        v-if="form.id"
        label="试运行"
      >
        <el-input
          v-model="args"
          placeholder="按已保存的配置执行，填写 JSON 对象"
        />
        <el-button
          v-hasPermi="['ai:tool:update']"
          :loading="testing"
          @click="testTool"
        >试运行</el-button>
        <p v-if="result">{{ result.success ? '成功' : '失败' }} · {{ result.elapsedMs }} ms</p>
        <pre v-if="result">{{ result.result }}</pre>
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button
        type="primary"
        :loading="saving"
        @click="submitForm"
      >确 定</el-button>
      <el-button @click="visible = false">取 消</el-button>
    </span>
  </el-dialog>
</template>
<script>
import * as ToolApi from '@/api/ai/tool'
function validObject(value) {
  if (!value || !value.trim()) {
    return true
  }
  try {
    const data = JSON.parse(value)
    return data !== null && typeof data === 'object' && !Array.isArray(data)
  } catch {
    return false
  }
}
export default {
  name: 'AiToolForm',
  data() {
    return {
      visible: false,
      form: {},
      saving: false,
      beans: [],
      testing: false,
      args: '{}',
      result: null,
      required: [{ required: true, whitespace: true, message: '请填写必填项' }],
      schemaRules: [
        {
          validator: (rule, value, callback) =>
            callback(validObject(value) ? undefined : new Error('需为合法 JSON 对象')),
          trigger: 'blur'
        }
      ]
    }
  },
  methods: {
    async open(id) {
      this.result = null
      this.args = '{}'
      const data = id
        ? (await ToolApi.getToolMy(id)).data
        : { type: 3, status: 0, needConfirm: false, version: '1.0.0' }
      const form = {}
      for (const field of [
        'id',
        'name',
        'code',
        'category',
        'description',
        'status',
        'type',
        'beanName',
        'scriptCode',
        'needConfirm',
        'version',
        'inputSchema',
        'outputSchema'
      ]) {
        form[field] = data[field]
      }
      this.form = form
      this.visible = true
      this.$nextTick(() => this.$refs.form.clearValidate())
      this.beans = (await ToolApi.getToolBeanNameList()).data || []
    },
    async testTool() {
      if (!validObject(this.args)) {
        this.$modal.msgWarning('入参需为合法 JSON 对象')
        return
      }
      this.testing = true
      this.result = null
      try {
        this.result = (await ToolApi.testToolMy(this.form.id, this.args)).data
      } finally {
        this.testing = false
      }
    },
    submitForm() {
      this.$refs.form.validate(async(valid) => {
        if (!valid) {
          return
        }
        this.saving = true
        try {
          const data = { ...this.form }
          if (data.type === 1) {
            delete data.scriptCode
          } else {
            delete data.beanName
          }
          await (data.id ? ToolApi.updateToolMy : ToolApi.createToolMy)(data)
          this.$modal.msgSuccess('保存成功')
          this.visible = false
          this.$emit('success')
        } finally {
          this.saving = false
        }
      })
    }
  }
}
</script>
