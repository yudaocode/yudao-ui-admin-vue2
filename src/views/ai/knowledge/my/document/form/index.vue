<template>
  <div class="app-container knowledge-document-form">
    <el-card v-loading="busy">
      <div slot="header">
        <el-button
          type="text"
          icon="el-icon-arrow-left"
          @click="handleBack"
        >返回</el-button>
        <span>{{ documentId ? '修改文档分段规则' : '导入知识库文档' }}</span>
      </div>
      <el-steps
        :active="step"
        finish-status="success"
        simple
      >
        <el-step title="导入来源" />
        <el-step title="导入规则" />
        <el-step title="提交导入" />
      </el-steps>
      <upload-step
        v-if="step === 0"
        :model="form"
        @next="step = 1"
        @add="form.list.push($event)"
        @remove="form.list.splice($event, 1)"
      />
      <split-step
        v-else-if="step === 1"
        :model="form"
        @prev="step = 0"
        @update="form = { ...form, ...$event }"
        @next="submit"
      />
      <process-step
        v-else
        :model="form"
        @back="handleBack"
      />
    </el-card>
  </div>
</template>
<script>
import { KnowledgeDocumentApi } from '@/api/ai/knowledge/document'
import UploadStep from './UploadStep.vue'
import SplitStep from './SplitStep.vue'
import ProcessStep from './ProcessStep.vue'
export default {
  name: 'AiKnowledgeDocumentForm',
  components: { UploadStep, SplitStep, ProcessStep },
  beforeRouteUpdate(to, from, next) {
    if (this.busy) return next(false)
    next()
    this.$nextTick(() => {
      Object.assign(this.$data, this.$options.data.call(this))
      this.loadDocument()
    })
  },
  data() {
    return {
      step: 0,
      busy: false,
      documentId: this.$route.query.id,
      form: {
        knowledgeId: this.$route.query.knowledgeId || undefined,
        list: [],
        documentIds: [],
        items: [],
        chunkStrategy: 1,
        chunkMaxTokens: 500
      }
    }
  },
  created() {
    this.loadDocument()
  },
  methods: {
    async loadDocument() {
      if (!this.documentId) return
      this.busy = true
      try {
        const { data } = await KnowledgeDocumentApi.getKnowledgeDocument(this.documentId)
        this.form = { ...this.form, ...data }
        this.step = 1
      } catch {
        this.handleBack()
      } finally {
        this.busy = false
      }
    },
    async submit() {
      if (this.busy) return
      const {
        id,
        name,
        knowledgeId,
        list,
        chunkStrategy,
        chunkMaxTokens,
        chunkOverlapTokens,
        delimiter,
        chunkRegex,
        chunkModelId
      } = this.form
      if (
        !knowledgeId ||
        !chunkMaxTokens ||
        chunkOverlapTokens >= chunkMaxTokens ||
        (chunkStrategy === 2 && !delimiter) ||
        (chunkStrategy === 3 && !chunkRegex) ||
        (chunkStrategy === 4 && !chunkModelId)
      ) {
        return this.$message.warning('请完善知识库和分段规则')
      }
      const rules = {
        chunkStrategy,
        chunkMaxTokens,
        chunkOverlapTokens,
        delimiter: chunkStrategy === 2 ? delimiter : undefined,
        chunkRegex: chunkStrategy === 3 ? chunkRegex : undefined,
        chunkModelId: chunkStrategy === 4 ? chunkModelId : undefined
      }
      this.busy = true
      try {
        if (this.documentId) {
          await KnowledgeDocumentApi.updateKnowledgeDocument({ id, name, ...rules })
          await KnowledgeDocumentApi.rechunkKnowledgeDocument(id)
          this.$message.success('保存成功')
          return this.handleBack()
        }
        const { data: preview } = await KnowledgeDocumentApi.previewKnowledgeDocumentImport({
          knowledgeId,
          list: list.map(({ name, url }) => ({ name, url }))
        })
        if (!preview?.length || preview.length !== list.length) return this.$message.error('导入预览不完整')
        const rejected = preview.find((item) => item.result === 1)
        if (rejected) return this.$message.error(rejected.message || '文档被拒绝')
        if (
          !(await this.$confirm(preview.map((item) => item.name + '：' + item.message).join('；'), '确认导入')
            .then(() => true)
            .catch(() => false))
        ) {
          return
        }
        const { data } = await KnowledgeDocumentApi.createKnowledgeDocumentList({
          knowledgeId,
          ...rules,
          expectedDedupStrategy: preview[0].dedupStrategy,
          expectedDedupAction: preview[0].dedupAction,
          list: list.map((file, i) => ({
            ...file,
            expectedResult: preview[i].result,
            expectedMatchedDocumentId: preview[i].matchedDocumentId
          }))
        })
        this.form.documentIds = data.ids || []
        this.form.items = data.items || []
        this.step = 2
      } catch (e) {
        if (e.message) this.$message.error(e.message)
      } finally {
        this.busy = false
      }
    },
    handleBack() {
      this.$router.push({ path: '/ai/knowledge/document', query: { knowledgeId: this.form.knowledgeId }})
    }
  }
}
</script>
