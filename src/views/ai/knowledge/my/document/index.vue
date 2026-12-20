<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      :model="queryParams"
      :inline="true"
      size="small"
      @submit.native.prevent
    >
      <el-form-item
        label="文件名称"
        prop="name"
      >
        <el-input
          v-model="queryParams.name"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="知识库编号"
        prop="knowledgeId"
      >
        <el-input
          v-model="queryParams.knowledgeId"
          clearable
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          icon="el-icon-search"
          @click="handleQuery"
        >搜索</el-button>
        <el-button
          icon="el-icon-refresh"
          @click="resetQuery"
        >重置</el-button>
        <el-button
          :disabled="!queryParams.knowledgeId"
          @click="
            $router.push({
              name: 'AiKnowledgeDocumentCreate',
              query: { knowledgeId: queryParams.knowledgeId }
            })
          "
        >
          导入文档
        </el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
      stripe
      :show-overflow-tooltip="true"
    >
      <el-table-column
        label="编号"
        prop="id"
        width="90"
      />
      <el-table-column
        label="文档名称"
        prop="name"
        min-width="220"
      />
      <el-table-column
        label="来源"
        prop="source"
        width="100"
      >
        <template slot-scope="{ row }">{{ { 10: '上传文件', 20: '网址' }[row.source] || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="类型"
        prop="fileType"
        width="90"
      />
      <el-table-column
        label="分段数"
        prop="chunkCount"
        width="90"
      />
      <el-table-column
        label="处理状态"
        prop="processStatus"
        width="110"
      >
        <template slot-scope="{ row }">
          {{ ['待处理', '解析中', '处理中', '已完成', '失败'][row.processStatus] || '-' }}
        </template>
      </el-table-column>
      <el-table-column
        label="失败原因"
        prop="processErrorMessage"
        show-overflow-tooltip
        min-width="130"
      />
      <el-table-column
        label="创建时间"
        prop="createTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="325"
        fixed="right"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            size="mini"
            @click="$refs.preview.open(scope.row.id)"
          >预览</el-button>
          <el-button
            type="text"
            @click="$refs.images.open(scope.row.id)"
          >图片</el-button>
          <el-button
            type="text"
            @click="openChunks(scope.row)"
          >分段</el-button>
          <el-button
            type="text"
            @click="
              $router.push({
                name: 'AiKnowledgeDocumentUpdate',
                query: { id: scope.row.id, knowledgeId: scope.row.knowledgeId }
              })
            "
          >
            分段规则
          </el-button>
          <el-button
            type="text"
            size="mini"
            :disabled="[0, 1, 2].includes(scope.row.processStatus)"
            @click="handleReprocess(scope.row.id)"
          >
            重新处理
          </el-button>
          <el-button
            type="text"
            size="mini"
            :disabled="[0, 1, 2].includes(scope.row.processStatus)"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <KnowledgeDocumentPreview ref="preview" />
    <KnowledgeDocumentImages ref="images" />
    <Pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
  </div>
</template>
<script>
import KnowledgeDocumentPreview from './KnowledgeDocumentPreview.vue'
import KnowledgeDocumentImages from './KnowledgeDocumentImages.vue'
import { KnowledgeDocumentApi } from '@/api/ai/knowledge/document'
export default {
  name: 'AiKnowledgeDocument',
  components: { KnowledgeDocumentPreview, KnowledgeDocumentImages },
  beforeRouteUpdate(to, from, next) {
    this.queryParams.knowledgeId = to.query.knowledgeId
    this.handleQuery()
    next()
  },
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, name: undefined, knowledgeId: undefined }
    }
  },
  created() {
    this.queryParams.knowledgeId = this.$route.query.knowledgeId ? this.$route.query.knowledgeId : undefined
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
    async getList(quiet = false) {
      clearTimeout(this.timer)
      if (!this.queryParams.knowledgeId) {
        this.list = []
        this.total = 0
        this.loading = false
        return
      }
      const id = this.queryParams.knowledgeId
      this.loading = quiet !== true
      return KnowledgeDocumentApi.getKnowledgeDocumentPage(this.queryParams)
        .then((response) => {
          if (id !== this.queryParams.knowledgeId) return
          const data = response.data || {}
          this.list = data.list || data.records || []
          this.total = data.total || 0
          if (
            !this.paused &&
            !this._isDestroyed &&
            this.list.some((row) => [0, 1, 2].includes(row.processStatus))
          ) {
            clearTimeout(this.timer)
            this.timer = setTimeout(() => this.getList(true).catch(() => {}), 3000)
          }
        })
        .finally(() => {
          if (id === this.queryParams.knowledgeId) this.loading = false
        })
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams.knowledgeId = this.$route.query.knowledgeId
      this.queryParams.name = undefined
      this.handleQuery()
    },
    openChunks(row) {
      this.$router.push({
        path: '/ai/knowledge/chunk',
        query: { documentId: row.id, knowledgeId: row.knowledgeId }
      })
    },
    handleReprocess(id) {
      KnowledgeDocumentApi.reprocessKnowledgeDocumentList([id]).then(() => {
        this.$modal.msgSuccess('已提交重新处理')
        this.getList()
      })
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该文档吗？')
        .then(() => KnowledgeDocumentApi.deleteKnowledgeDocument(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
