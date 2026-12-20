<template>
  <div class="app-container">
    <el-form
      label-width="95px"
      :disabled="busy"
    >
      <el-form-item label="对话模型">
        <el-select
          v-model="modelId"
          filterable
        >
          <el-option
            v-for="model in models"
            :key="model.id"
            :value="model.id"
            :label="model.name"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="写作场景">
        <el-radio-group v-model="type">
          <el-radio-button :label="1">文章写作</el-radio-button>
          <el-radio-button :label="2">回复</el-radio-button>
          <el-radio-button :label="3">通用写作</el-radio-button>
          <el-radio-button :label="4">周报</el-radio-button>
          <el-radio-button :label="5">小红书</el-radio-button>
          <el-radio-button :label="6">润色 / 改写</el-radio-button>
          <el-radio-button :label="7">翻译</el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        v-if="[2, 4, 6, 7].includes(type)"
        label="原文"
      >
        <el-input
          v-model="originalContent"
          type="textarea"
          :rows="4"
        />
      </el-form-item>
      <template v-if="type === 4">
        <el-form-item label="周期"><el-input v-model="scenes[4].period" /></el-form-item>
        <el-form-item label="岗位"><el-input v-model="scenes[4].role" /></el-form-item>
      </template>
      <template v-if="type === 5">
        <el-form-item label="受众"><el-input v-model="scenes[5].audience" /></el-form-item>
        <el-form-item label="风格"><el-input v-model="scenes[5].style" /></el-form-item>
        <el-form-item label="话题数">
          <el-input-number
            v-model="scenes[5].tagCount"
            :min="0"
            :max="10"
          />
          <el-checkbox v-model="scenes[5].emoji">使用表情</el-checkbox>
        </el-form-item>
      </template>
      <el-form-item
        v-if="type === 6"
        label="处理方式"
      ><el-input v-model="scenes[6].mode" /></el-form-item>
      <template v-if="type === 7">
        <el-form-item
          v-for="(label, key) in { sourceLanguage: '源语言', targetLanguage: '目标语言' }"
          :key="key"
          :label="label"
        >
          <el-select v-model="scenes[7][key]">
            <el-option
              v-for="lang in languages"
              :key="lang.value"
              :label="lang.label"
              :value="lang.value"
              :disabled="key === 'targetLanguage' && lang.value === 1"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="领域">
          <el-input v-model="scenes[7].domain" />
          <el-checkbox v-model="scenes[7].preserveFormat">保留格式</el-checkbox>
        </el-form-item>
      </template>
      <el-form-item
        v-for="(label, key) in fields"
        :key="key"
        :label="label"
      >
        <el-select
          v-model="options[key]"
          clearable
        >
          <el-option
            v-for="dict in getDictDatas('ai_write_' + key)"
            :key="dict.value"
            :label="dict.label"
            :value="Number(dict.value)"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="提示词"><el-input
        v-model.trim="prompt"
        type="textarea"
        :rows="6"
      /></el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :disabled="
            busy ||
              !modelId ||
              ([1, 2, 3, 5].includes(type) && !prompt) ||
              ([2, 4, 6, 7].includes(type) && !originalContent.trim())
          "
          @click="generate"
        >
          生成
        </el-button>
      </el-form-item>
    </el-form>
    <el-button
      v-if="busy"
      @click="stop"
    >停止生成</el-button>
    <el-input
      v-model="result"
      type="textarea"
      :rows="16"
      :readonly="busy"
    />
  </div>
</template>
<script>
import { getIntDictOptions } from '@/utils/dict'
import { ModelApi } from '@/api/ai/model'
import { WriteApi } from '@/api/ai/creation/write'

export default {
  name: 'AiWriteMy',

  data() {
    return {
      models: [],
      modelId: undefined,
      options: {},
      prompt: '',
      result: '',
      busy: false,
      type: 1,
      scenes: {
        4: { period: '本周', role: '' },
        5: { audience: '', style: '', emoji: true, tagCount: 5 },
        6: { mode: '润色' },
        7: { sourceLanguage: 1, targetLanguage: 3, preserveFormat: true, domain: '' }
      },
      originalContent: ''
    }
  },
  computed: {
    fields() {
      const fields = {}
      if (this.type <= 5) Object.assign(fields, { length: '长度', language: '语言' })
      if (this.type <= 3) fields.format = '格式'
      if (this.type !== 5) fields.tone = '语气'
      return fields
    },
    languages() {
      return getIntDictOptions('ai_write_language')
    }
  },
  async created() {
    this.models = (await ModelApi.getModelSimpleList(1)).data || []
  },
  deactivated() {
    this.stop()
  },
  beforeDestroy() {
    this.stop()
  },
  methods: {
    stop() {
      if (this.controller) this.controller.abort()
    },
    async generate() {
      if (this.type === 5 && !this.scenes[5].audience?.trim()) return this.$message.warning('请填写受众')
      if (this.type === 7 && this.scenes[7].sourceLanguage === this.scenes[7].targetLanguage) { return this.$message.warning('源语言和目标语言不能相同') }
      this.busy = true
      this.result = ''
      this.controller = new AbortController()
      const data = {
        ...Object.fromEntries(
          Object.entries(this.options).filter(([key, value]) => this.fields[key] && value !== '')
        ),
        prompt: this.prompt,
        modelId: this.modelId,
        type: this.type,
        sceneParams: this.scenes[this.type],
        originalContent: [2, 4, 6, 7].includes(this.type) ? this.originalContent : undefined
      }
      try {
        await WriteApi.generateWrite({
          data,
          ctrl: this.controller,
          onMessage: ({ data }) => {
            if (!data || data === '[DONE]') return
            const event = JSON.parse(data)
            if (event.code !== 0) throw new Error(event.msg || '生成失败')
            if (event.data?.content) this.result += event.data.content
          }
        })
      } catch (e) {
        this.$message.error(e.message)
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
