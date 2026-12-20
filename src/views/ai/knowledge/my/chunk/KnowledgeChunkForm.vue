<template>
  <el-dialog
    :title="readonly ? '查看分段' : form.id ? '编辑分段' : '新增分段'"
    :visible.sync="visible"
    width="700px"
  >
    <el-descriptions
      v-if="readonly"
      border
    >
      <el-descriptions-item label="来源">
        {{ { 10: '正文', 20: '图片' }[form.source] || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="Token">{{ form.tokens ?? '-' }}</el-descriptions-item>
      <el-descriptions-item label="召回次数">{{ form.retrievalCount ?? '-' }}</el-descriptions-item>
    </el-descriptions>
    <el-form
      ref="form"
      :model="form"
    >
      <el-form-item label="内容">
        <el-input
          v-model="form.content"
          :readonly="readonly"
          type="textarea"
          :rows="12"
        />
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button
        v-if="!readonly"
        type="primary"
        :loading="loading"
        @click="submit"
      >保存</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { KnowledgeChunkApi } from '@/api/ai/knowledge/chunk'
export default {
  name: 'KnowledgeChunkForm',
  data() {
    return { readonly: false, visible: false, loading: false, form: { id: undefined, content: '' }}
  },
  methods: {
    open(data, readonly = false) {
      this.readonly = readonly
      this.form = Object.assign({ id: undefined, content: '' }, data)
      this.visible = true
    },
    submit() {
      if (this.readonly) return
      if (!this.form.content?.trim()) return this.$message.warning('请输入分段内容')
      this.loading = true
      const { id, documentId, content } = this.form
      return (
        id
          ? KnowledgeChunkApi.updateKnowledgeChunk({ id, content })
          : KnowledgeChunkApi.createKnowledgeChunk({ documentId, content })
      )
        .then(() => {
          this.$emit('success')
          this.visible = false
        })
        .finally(() => {
          this.loading = false
        })
    }
  }
}
</script>
