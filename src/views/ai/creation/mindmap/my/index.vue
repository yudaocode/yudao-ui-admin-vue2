<template>
  <div class="app-container">
    <el-form
      label-width="95px"
      :disabled="busy"
    >
      <el-form-item label="输入方式">
        <el-radio-group v-model="direct">
          <el-radio-button :label="false">AI 生成</el-radio-button>
          <el-radio-button :label="true">Markdown</el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        v-if="!direct"
        label="对话模型"
      >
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

      <el-form-item :label="direct ? 'Markdown' : '提示词'">
        <el-input
          v-model.trim="prompt"
          type="textarea"
          :rows="6"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :disabled="!prompt || (!direct && !modelId)"
          @click="direct ? (result = prompt) : generate()"
        >
          {{ direct ? '渲染' : '生成' }}
        </el-button>
      </el-form-item>
    </el-form>
    <el-button
      v-if="busy"
      @click="stop"
    >停止生成</el-button>
    <mind-map-right
      :generated-content="result"
      :is-end="!!result && !busy"
      :is-generating="busy"
      :is-start="!busy && !result"
    />
  </div>
</template>
<script>
import { ModelApi } from '@/api/ai/model'
import { MindMapApi } from '@/api/ai/creation/mindmap'
import MindMapRight from '@/views/ai/mindmap/index/components/Right.vue'
export default {
  name: 'AiMindMapMy',
  components: { MindMapRight },
  data() {
    return { direct: false, models: [], modelId: undefined, prompt: '', result: '', busy: false }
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
      this.busy = true
      this.result = ''
      this.controller = new AbortController()
      const data = { prompt: this.prompt, modelId: this.modelId }
      try {
        await MindMapApi.generateMindMap({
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
