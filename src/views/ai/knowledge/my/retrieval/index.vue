<template>
  <div class="app-container retrieval-page">
    <el-card
      shadow="never"
      class="query-card"
    >
      <div slot="header">
        <span>知识库召回测试</span>
        <span class="knowledge-name">{{ knowledgeName || '知识库 #' + knowledgeId }}</span>
      </div>
      <el-form
        :model="form"
        label-width="110px"
      >
        <el-form-item label="测试问题">
          <el-input
            v-model="form.query"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            placeholder="请输入要检索的问题"
          />
        </el-form-item>
        <el-form-item label="Top K"><el-input-number
          v-model="form.topK"
          :min="1"
          :max="100"
        /></el-form-item>
        <el-form-item label="相似度阈值">
          <el-input-number
            v-model="form.similarityThreshold"
            :min="0"
            :max="1"
            :step="0.05"
            :precision="2"
          />
        </el-form-item>
        <el-form-item label="相邻分段数">
          <el-input-number
            v-model="form.neighborChunkCount"
            :min="0"
            :max="3"
          />
        </el-form-item>
        <el-form-item label="召回候选上限">
          <el-input-number
            v-model="form.recallCandidateCount"
            :min="1"
            :max="500"
          />
        </el-form-item>
        <el-form-item label="重排模型">
          <ModelSelect
            v-model="form.rerankModelId"
            :type="6"
            clearable
            placeholder="沿用库配置"
          />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            :loading="loading"
            @click="search(false)"
          >开始测试</el-button>
          <el-button
            :loading="loading"
            @click="search(true)"
          >对比三种模式</el-button>
          <el-button @click="reset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    <el-card
      v-if="searched"
      shadow="never"
      class="result-card"
    >
      <div slot="header">
        <span>召回结果</span>
        <span class="result-count">共 {{ results.length }} 条</span>
      </div>
      <el-radio-group
        v-if="comparisons.length"
        v-model="selected"
      >
        <el-radio-button
          v-for="(entry, i) in comparisons"
          :key="entry.requestedMode"
          :label="i"
        >
          {{ entry.requestedMode }}（{{ (entry.list || []).length }}）
        </el-radio-button>
      </el-radio-group>
      <p v-if="result.mode">实际检索模式：{{ result.mode }}</p>
      <el-alert
        v-if="result.failed"
        type="error"
        :title="result.msg || '检索失败'"
        :closable="false"
      />
      <el-alert
        v-if="result.degraded"
        type="warning"
        :title="(result.degradeReasons || []).join('；') || '本次检索已降级'"
        :closable="false"
      />
      <el-collapse v-if="result.effective || result.diagnostics">
        <el-collapse-item title="实际检索配置与诊断">
          <pre>{{ result.effective }}</pre>
          <pre>{{ result.diagnostics }}</pre>
        </el-collapse-item>
      </el-collapse>
      <el-empty
        v-if="!results.length && !result.failed"
        description="没有命中分段"
      />
      <el-card
        v-for="(item, index) in results"
        :key="item.chunkId || item.id || index"
        shadow="never"
        class="result-item"
      >
        <div slot="header">
          <span>#{{ index + 1 }} {{ item.documentName || '未知文档' }}</span>
          <el-tag size="mini">{{ item.score == null ? '-' : item.score }}</el-tag>
        </div>
        <p
          v-for="row in item.neighborBefore"
          :key="'before' + row.chunkId"
        >上文：{{ row.content }}</p>
        <div class="result-content">{{ item.content || item.text || '-' }}</div>
        <p
          v-for="row in item.neighborAfter"
          :key="'after' + row.chunkId"
        >下文：{{ row.content }}</p>
        <el-image
          v-for="image in item.images"
          :key="image.id"
          :src="image.url"
          :preview-src-list="[image.url]"
          style="width: 150px"
        />
      </el-card>
    </el-card>
  </div>
</template>
<script>
import { KnowledgeApi } from '@/api/ai/knowledge'
import { KnowledgeChunkApi } from '@/api/ai/knowledge/chunk'
import ModelSelect from '@/views/ai/model/components/ModelSelect.vue'

function defaultForm() {
  return {
    query: '',
    topK: undefined,
    similarityThreshold: undefined,
    neighborChunkCount: undefined,
    recallCandidateCount: undefined,
    rerankModelId: undefined
  }
}
export default {
  name: 'AiKnowledgeRetrieval',
  components: { ModelSelect },
  beforeRouteUpdate(to, from, next) {
    Object.assign(this.$data, this.$options.data.call(this))
    this.loadKnowledge(to.query)
    next()
  },
  data() {
    return {
      knowledgeId: undefined,
      knowledgeName: '',
      loading: false,
      searched: false,
      response: {},
      comparisons: [],
      selected: 0,
      form: defaultForm()
    }
  },
  computed: {
    result() {
      return this.comparisons[this.selected] || this.response
    },
    results() {
      return this.result.list || []
    }
  },
  created() {
    this.loadKnowledge(this.$route.query)
  },
  methods: {
    loadKnowledge(query) {
      this.knowledgeId = query.knowledgeId || query.id
      if (this.knowledgeId) {
        const id = this.knowledgeId
        KnowledgeApi.getKnowledge(id).then((response) => {
          if (id !== this.knowledgeId) return
          const data = response.data || {}
          this.knowledgeName = data.name || ''
        })
      }
    },
    async search(compare) {
      if (!this.knowledgeId) return this.$message.warning('请先选择知识库')
      if (!this.form.query.trim()) {
        this.$modal.msgWarning('请输入测试问题')
        return
      }
      this.loading = true
      this.searched = false
      this.selected = 0
      this.comparisons = []
      const form = this.form
      const { query, rerankModelId, ...searchConfig } = form
      const data = {
        knowledgeId: this.knowledgeId,
        content: query.trim(),
        searchConfig,
        rerankModelId: rerankModelId || undefined
      }
      try {
        if (compare) {
          const entries = await Promise.all(
            ['VECTOR', 'KEYWORD', 'HYBRID'].map(async(retrievalMode) => {
              try {
                const response = await KnowledgeChunkApi.searchKnowledgeChunkForCompare({
                  ...data,
                  retrievalMode
                })
                return { ...response.data, requestedMode: retrievalMode }
              } catch (error) {
                return { requestedMode: retrievalMode, failed: true, msg: error.message }
              }
            })
          )
          if (this.form !== form) return
          this.comparisons = entries
        } else {
          const response = await KnowledgeChunkApi.searchKnowledgeChunk(data)
          if (this.form !== form) return
          this.response = response.data || {}
        }
        this.searched = true
      } finally {
        if (this.form === form) this.loading = false
      }
    },
    reset() {
      this.form = defaultForm()
      this.loading = false
      this.response = {}
      this.comparisons = []
      this.searched = false
    }
  }
}
</script>
<style scoped>
.knowledge-name,
.result-count {
  margin-left: 16px;
  color: #909399;
}
.query-card,
.result-card {
  margin-bottom: 16px;
}
.result-item {
  margin-bottom: 12px;
}
.result-content {
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.6;
}
</style>
