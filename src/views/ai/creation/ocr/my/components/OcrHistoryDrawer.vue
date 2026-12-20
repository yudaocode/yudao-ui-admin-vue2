<template>
  <el-drawer
    title="识别记录"
    :visible.sync="visible"
    size="460px"
    @open="getList"
  >
    <el-empty
      v-if="!loading && !list.length"
      description="暂无识别记录"
    />
    <div
      v-for="item in list"
      :key="item.id"
      class="history-item"
    >
      <el-image
        :src="item.imageUrl"
        fit="cover"
      />
      <div>
        <div>{{ item.fileName }}</div>
        <div>{{ item.originalText || item.errorMessage }}</div>
        <el-button
          type="text"
          @click="$emit('open', item)"
        >打开</el-button>
        <el-button
          type="text"
          @click="handleDelete(item)"
        >删除</el-button>
      </div>
    </div>
  </el-drawer>
</template>
<script>
import { OcrApi } from '@/api/ai/creation/ocr'
export default {
  name: 'AiOcrHistoryDrawer',
  props: { currentId: { type: [String, Number], default: undefined }},
  data() {
    return { visible: false, loading: false, list: [] }
  },
  methods: {
    open() {
      this.visible = true
    },
    getList() {
      this.loading = true
      return OcrApi.getOcrMyPage({ pageNo: 1, pageSize: 20 })
        .then((res) => {
          this.list = (res.data && (res.data.list || res.data.records)) || []
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleDelete(item) {
      return OcrApi.deleteOcrMy(item.id).then(() => this.getList())
    }
  }
}
</script>
<style scoped>
.history-item {
  display: flex;
  gap: 12px;
  padding: 10px;
  border-bottom: 1px solid #ebeef5;
}
.history-item .el-image {
  width: 64px;
  height: 64px;
}
</style>
