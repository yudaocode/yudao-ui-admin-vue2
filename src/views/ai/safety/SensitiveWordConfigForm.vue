<template>
  <el-dialog
    :title="form.id == null ? '新增敏感词配置' : '修改敏感词配置'"
    :visible.sync="visible"
    :show-close="!saving"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    width="620px"
    append-to-body
  >
    <el-form
      ref="form"
      v-loading="saving"
      :model="form"
      :rules="rules"
      label-width="100px"
    >
      <el-form-item
        label="配置名称"
        prop="name"
      >
        <el-input
          v-model="form.name"
          maxlength="100"
        />
      </el-form-item>
      <el-form-item
        label="分类"
        prop="category"
      >
        <el-select
          v-model="form.category"
          placeholder="请选择分类"
        >
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY)"
            :key="item.value"
            :value="item.value"
            :label="item.label"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        label="描述"
        prop="description"
      >
        <el-input
          v-model="form.description"
          type="textarea"
          maxlength="512"
        />
      </el-form-item>
      <el-form-item
        label="敏感词"
        prop="words"
      >
        <el-input
          v-model="wordText"
          type="textarea"
          :rows="5"
          placeholder="每行一个敏感词，自动去重"
          @input="handleWordsChange"
        />
        <div>共 {{ form.words.length }} 个，匹配时忽略大小写、全半角和繁简体</div>
      </el-form-item>
      <el-form-item
        label="命中动作"
        prop="action"
      >
        <el-radio-group v-model="form.action">
          <el-radio
            v-for="item in getIntDictOptions(DICT_TYPE.AI_SENSITIVE_WORD_ACTION)"
            :key="item.value"
            :label="item.value"
          >{{ item.label }}</el-radio>
        </el-radio-group>
        <div>{{ actionTip }}</div>
      </el-form-item>
      <el-form-item
        v-if="form.action === 2"
        label="替换文本"
        prop="replacement"
      >
        <el-input
          v-model="form.replacement"
          maxlength="64"
        />
      </el-form-item>
      <el-form-item
        label="状态"
        prop="status"
      >
        <el-radio-group v-model="form.status">
          <el-radio
            v-for="item in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="item.value"
            :label="item.value"
          >{{ item.label }}</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <div slot="footer">
      <el-button
        type="primary"
        :loading="saving"
        @click="submitForm"
      >确 定</el-button>
      <el-button
        :disabled="saving"
        @click="visible = false"
      >取 消</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { getIntDictOptions } from '@/utils/dict'
import * as SafetyApi from '@/api/ai/safety'

function defaultForm() {
  return { name: '', category: undefined, description: '', words: [], action: 1, replacement: '***', status: 0 }
}

export default {
  name: 'SensitiveWordConfigForm',
  data() {
    return {
      visible: false,
      saving: false,
      openSequence: 0,
      wordText: '',
      form: defaultForm(),
      rules: {
        name: [{ required: true, whitespace: true, message: '配置名称不能为空', trigger: 'blur' }],
        category: [{ required: true, message: '请选择分类', trigger: 'change' }],
        words: [
          { type: 'array', required: true, min: 1, max: 5000, message: '请输入 1 至 5000 个敏感词', trigger: 'change' },
          { type: 'array', validator: (rule, words, callback) => {
            const invalid = words.some(word => !word.trim() || word.length > 64)
            callback(invalid ? new Error('敏感词不能为空或超过 64 个字符') : undefined)
          }, trigger: 'change' }
        ],
        action: [{ required: true, message: '请选择命中动作', trigger: 'change' }],
        replacement: [{ validator: (rule, value, callback) => {
          callback(this.form.action === 2 && !String(value || '').trim() ? new Error('替换文本不能为空') : undefined)
        }, trigger: 'blur' }],
        status: [{ required: true, message: '请选择状态', trigger: 'change' }]
      }
    }
  },
  computed: {
    actionTip() {
      if (this.form.action === 1) return '提问命中时拒绝发送，并要求模型拒答相关话题'
      if (this.form.action === 2) return '替换提问中的敏感词，并要求模型在回复时使用替换文本'
      return '只记录日志，照常发送'
    }
  },
  methods: {
    getIntDictOptions,
    async open(id) {
      if (this.saving) return
      const sequence = ++this.openSequence
      this.form = { ...defaultForm(), id }
      this.wordText = ''
      this.visible = true
      this.$nextTick(() => this.$refs.form.clearValidate())
      if (id == null) return
      this.saving = true
      try {
        const { data } = await SafetyApi.getSensitiveWordConfig(id)
        if (sequence !== this.openSequence) return
        if (!data) {
          this.$modal.msgError('敏感词配置不存在')
          this.visible = false
          return
        }
        this.form = { ...data, words: data.words || [] }
        this.wordText = this.form.words.join('\n')
      } catch {
        if (sequence === this.openSequence) this.visible = false
      } finally {
        if (sequence === this.openSequence) this.saving = false
      }
    },
    handleWordsChange(text) {
      this.form.words = [...new Set(text.split(/[\r\n]+/).map(word => word.trim()).filter(Boolean))]
    },
    async submitForm() {
      if (this.saving) return
      this.saving = true
      try {
        if (!(await this.$refs.form.validate().catch(() => false))) return
        const create = this.form.id == null
        const save = create ? SafetyApi.createSensitiveWordConfig : SafetyApi.updateSensitiveWordConfig
        await save(this.form)
        this.$modal.msgSuccess(create ? '新增成功' : '修改成功')
        this.visible = false
        this.$emit('success')
      } catch (error) {
        console.error('敏感词配置保存失败:', error)
      } finally {
        this.saving = false
      }
    }
  }
}
</script>
