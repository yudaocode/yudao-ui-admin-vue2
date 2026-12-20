<template>
  <div class="image-works">
    <div class="toolbar">
      <b>我的作品（{{ total }}）</b>
      <el-button
        size="mini"
        type="primary"
        :loading="loading"
        @click="getList"
      >刷新</el-button>
    </div>
    <el-row
      v-loading="loading"
      :gutter="12"
    >
      <el-col
        v-for="item in list"
        :key="item.id"
        :span="6"
      >
        <ImageCard
          :image="item"
          scope="mine"
          @delete="handleDelete"
          @acted="search"
        />
      </el-col>
    </el-row>
    <Pagination
      v-show="total"
      :total="total"
      :page.sync="query.pageNo"
      :limit.sync="query.pageSize"
      @pagination="getList"
    />
  </div>
</template>
<script>
import { ImageApi } from '@/api/ai/creation/image'
import ImageCard from './ImageCard.vue'
export default {
  name: 'AiImageWorks',
  components: { ImageCard },
  data() {
    return { list: [], total: 0, loading: false, query: { pageNo: 1, pageSize: 12 }}
  },
  created() {
    this.getList()
  },
  activated() {
    if (this.paused) {
      this.paused = false
      this.getList()
    }
  },
  deactivated() {
    this.paused = true
    clearTimeout(this.timer)
  },
  beforeDestroy() {
    clearTimeout(this.timer)
  },
  methods: {
    search() {
      this.query.pageNo = 1
      return this.getList()
    },
    getList(quiet = false) {
      clearTimeout(this.timer)
      const query = this.query
      const page = query.pageNo
      const size = query.pageSize
      const current = () =>
        !this._isDestroyed && query === this.query && page === query.pageNo && size === query.pageSize
      if (quiet !== true) {
        this.loading = true
        this.pollFailures = 0
      }
      return ImageApi.getImagePageMy(query, quiet === true)
        .then(({ data }) => {
          if (!current()) return
          this.list = data?.list || data?.records || []
          this.total = data?.total || 0
          this.pollFailures = 0
        })
        .catch(() => {
          if (current()) this.pollFailures = (this.pollFailures || 0) + 1
        })
        .finally(() => {
          if (!current()) return
          this.loading = false
          clearTimeout(this.timer)
          if (!this.paused && this.pollFailures < 3 && this.list.some((row) => [10].includes(row.status))) {
            this.timer = setTimeout(() => this.getList(true), 5000)
          }
        })
    },
    handleDelete(item) {
      return this.$modal
        .confirm('确定删除该作品吗？')
        .then(() => ImageApi.deleteImageMy(item.id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
          this.$emit('acted')
        })
        .catch(() => {})
    }
  }
}
</script>
<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
}
.image-works {
  min-height: 300px;
}
</style>
