<template>
  <div class="step">
    <el-result
      :icon="model.items.some((item) => item.changed) || !model.documentIds.length ? 'warning' : 'success'"
      :title="'实际导入 ' + model.documentIds.length + ' 个文档'"
    >
      <template slot="extra">
        <p
          v-for="doc in documents"
          :key="doc.id"
        >
          {{ doc.name || doc.id }} ·
          {{ ['待处理', '解析中', '处理中', '已完成', '失败'][doc.processStatus] }}
          {{ doc.processErrorMessage }}
        </p>
        <p
          v-for="(item, index) in model.items"
          :key="index"
        >{{ item.name }} · {{ item.message }}</p>
        <el-button
          type="primary"
          @click="$emit('back')"
        >返回文档列表</el-button>
      </template>
    </el-result>
  </div>
</template>
<script>
import { KnowledgeDocumentApi } from '@/api/ai/knowledge/document'
export default {
  name: 'AiKnowledgeProcessStep',
  props: { model: { type: Object, required: true }},
  data() {
    return { documents: [] }
  },
  created() {
    this.poll()
  },
  beforeDestroy() {
    clearTimeout(this.timer)
  },
  methods: {
    async poll() {
      const ids = this.model.documentIds
      if (!ids.length) return
      try {
        const { data } = await KnowledgeDocumentApi.getKnowledgeDocumentProcessList(ids)
        this.documents = Array.isArray(data) ? data : []
        if (
          this.documents.length === ids.length &&
          this.documents.every((d) => [3, 4].includes(d.processStatus))
        ) {
          return
        }
      } catch {
        /* 网络恢复后重新查询 */
      }
      if (!this._isDestroyed) this.timer = setTimeout(this.poll, 3000)
    }
  }
}
</script>
