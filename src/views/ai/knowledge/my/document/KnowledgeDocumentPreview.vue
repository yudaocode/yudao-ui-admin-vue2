<template>
  <el-dialog
    :title="'文档预览'"
    :visible.sync="visible"
    width="900px"
  >
    <el-tabs
      v-model="tab"
      v-loading="loading"
      @tab-click="load"
    >
      <el-tab-pane
        label="原文"
        name="ORIGINAL"
      >
        <pre class="preview-text">{{ content }}</pre>
      </el-tab-pane>
      <el-tab-pane
        label="Markdown"
        name="MARKDOWN"
      >
        <pre class="preview-text">{{ content }}</pre>
      </el-tab-pane>
      <el-tab-pane
        label="解析摘要"
        name="SUMMARY"
      >
        <pre class="preview-text">{{ content }}</pre>
      </el-tab-pane>
    </el-tabs>
  </el-dialog>
</template>
<script>
import { KnowledgeDocumentApi } from '@/api/ai/knowledge/document'
export default {
  name: 'KnowledgeDocumentPreview',
  data() {
    return { visible: false, loading: false, tab: 'ORIGINAL', id: undefined, content: '' }
  },
  methods: {
    open(id) {
      this.id = id
      this.visible = true
      this.tab = 'ORIGINAL'
      this.load()
    },
    load() {
      if (!this.id) return
      const { id, tab } = this
      this.content = ''
      this.loading = true
      return KnowledgeDocumentApi.previewKnowledgeDocument(this.id, this.tab)
        .then((res) => {
          if (this.id !== id || this.tab !== tab) return
          const data = res.data || {}
          this.content = data.content || data.mdContent || data.mdEmptyReason || '暂无内容'
        })
        .finally(() => {
          if (this.id === id && this.tab === tab) this.loading = false
        })
    }
  }
}
</script>
<style scoped>
.preview-text {
  max-height: 560px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
