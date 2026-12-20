<template>
  <el-drawer
    title="识别记录"
    :visible.sync="visible"
    size="460px"
    @open="getList"
  >
    <el-empty
      v-if="!list.length"
      description="暂无识别记录"
    />
    <div
      v-for="item in list"
      :key="item.id"
      class="history-item"
    >
      <div>{{ item.fileName }}</div>
      <el-tag size="mini">{{ item.status === 20 ? '识别成功' : '识别失败' }}</el-tag>
      <div class="muted">{{ item.originalText || item.errorMessage || '（无文字）' }}</div>
      <el-button
        type="text"
        @click="$emit('open', item)"
      >打开</el-button>
      <el-button
        type="text"
        @click="handleDelete(item)"
      >删除</el-button>
    </div>
    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
  </el-drawer>
</template>
<script>
import { AsrApi } from '@/api/ai/creation/asr'
export default {
  name: 'AiAsrHistoryDrawer',
  props: { currentId: { type: [String, Number], default: undefined }},
  data() {
    return { visible: false, loading: false, list: [], total: 0, queryParams: { pageNo: 1, pageSize: 10 }}
  },
  methods: {
    open() {
      this.visible = true
    },
    close() {
      this.visible = false
    },
    getList() {
      this.loading = true
      return AsrApi.getAsrMyPage(this.queryParams)
        .then((res) => {
          const data = res.data || {}
          this.list = data.list || []
          this.total = data.total || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleDelete(item) {
      return this.$modal
        .confirm('确定删除该识别记录吗？')
        .then(() => AsrApi.deleteAsrMy(item.id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.$emit('deleted', item.id)
          return this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
<style scoped>
.history-item {
  padding: 10px;
  border-bottom: 1px solid #eee;
}
.muted {
  color: #909399;
  font-size: 12px;
  margin: 6px 0;
}
</style>
