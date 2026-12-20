<template>
  <el-dialog
    title="识别详情"
    :visible.sync="visible"
    width="900px"
  >
    <el-descriptions
      v-loading="loading"
      :column="2"
      border
    >
      <el-descriptions-item label="编号">{{ detail.id }}</el-descriptions-item>
      <el-descriptions-item label="用户">{{ detail.userNickname || '-' }}</el-descriptions-item>
      <el-descriptions-item label="状态">
        {{ detail.status === 20 ? '识别成功' : '识别失败' }}
      </el-descriptions-item>
      <el-descriptions-item label="模型">{{ detail.modelName || detail.model || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="文件名"
        :span="2"
      >{{ detail.fileName || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="失败原因"
        :span="2"
      >{{ detail.errorMessage || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="识别原文"
        :span="2"
      >
        <pre>{{ detail.originalText || '-' }}</pre>
      </el-descriptions-item>
    </el-descriptions>
    <span slot="footer"><el-button @click="visible = false">关闭</el-button></span>
  </el-dialog>
</template>
<script>
import { AsrApi } from '@/api/ai/creation/asr'
export default {
  name: 'AiAsrDetail',
  data() {
    return { visible: false, loading: false, detail: {}}
  },
  methods: {
    open(id) {
      this.visible = true
      this.loading = true
      return AsrApi.getAsr(id)
        .then((res) => {
          this.detail = res.data || {}
        })
        .finally(() => {
          this.loading = false
        })
    }
  }
}
</script>
