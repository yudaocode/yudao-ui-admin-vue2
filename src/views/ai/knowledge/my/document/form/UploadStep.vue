<template>
  <div class="step">
    <el-upload
      action=""
      :auto-upload="false"
      :show-file-list="false"
      :on-change="upload"
    >
      <el-button :loading="uploading">上传文件</el-button>
    </el-upload>
    <el-form label-width="90px">
      <el-form-item label="远程链接"><el-input
        v-model="url"
        placeholder="http(s) 文档链接"
      /></el-form-item>
      <el-form-item label="显示名称"><el-input
        v-model="name"
        placeholder="文件名"
      /></el-form-item>
      <el-button
        type="primary"
        @click="add"
      >添加</el-button>
    </el-form>
    <el-table
      v-if="model.list.length"
      :data="model.list"
      size="mini"
    >
      <el-table-column
        prop="name"
        label="名称"
      />
      <el-table-column
        prop="url"
        label="地址"
      />
      <el-table-column label="操作">
        <template slot-scope="scope">
          <el-button
            type="text"
            @click="$emit('remove', scope.$index)"
          >移除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <div class="actions">
      <el-button
        type="primary"
        :disabled="uploading || !model.list.length"
        @click="$emit('next')"
      >
        下一步
      </el-button>
    </div>
  </div>
</template>
<script>
import { updateFile } from '@/api/infra/file'
export default {
  name: 'AiKnowledgeUploadStep',
  props: { model: { type: Object, required: true }},
  data() {
    return { url: '', name: '', uploading: false }
  },
  methods: {
    async upload(file) {
      if (this.uploading) return
      this.uploading = true
      try {
        const { data } = await updateFile({ file: file.raw })
        this.$emit('add', { url: data, name: file.name, source: 10, fileSize: file.size })
      } finally {
        this.uploading = false
      }
    },
    add() {
      if (!/^https?:\/\//.test(this.url) || !this.name) return this.$modal.msgError('请输入有效链接和名称')
      this.$emit('add', { url: this.url, name: this.name, source: 20 })
      this.url = ''
      this.name = ''
    }
  }
}
</script>
