<template>
  <el-dialog
    title="文档图片"
    :visible.sync="visible"
    width="800px"
  >
    <el-empty
      v-if="!images.length"
      description="暂无图片"
    />
    <div
      v-else
      class="image-grid"
    >
      <el-image
        v-for="item in images"
        :key="item.id || item.url"
        :src="item.url"
        fit="contain"
      />
    </div>
  </el-dialog>
</template>
<script>
import { KnowledgeDocumentApi } from '@/api/ai/knowledge/document'
export default {
  name: 'KnowledgeDocumentImages',
  data() {
    return { visible: false, images: [] }
  },
  methods: {
    open(id) {
      this.id = id
      this.images = []
      this.visible = true
      return KnowledgeDocumentApi.getKnowledgeDocumentImageList(id).then((res) => {
        if (this.id !== id) return
        this.images = Array.isArray(res.data) ? res.data : []
      })
    }
  }
}
</script>
<style scoped>
.image-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
</style>
