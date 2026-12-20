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
        label="文档编号"
        prop="documentId"
      >
        <el-input
          v-model="queryParams.documentId"
          clearable
        />
      </el-form-item>
      <el-form-item
        label="关键字"
        prop="content"
      >
        <el-input
          v-model="queryParams.content"
          clearable
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          icon="el-icon-search"
          @click="handleQuery"
        >搜索</el-button>
        <el-button @click="resetSearch">重置</el-button>
        <el-button
          :disabled="!queryParams.documentId"
          @click="$refs.editor.open({ documentId: queryParams.documentId })"
        >
          新增分段
        </el-button>
        <el-button @click="goBack">返回</el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
      stripe
    >
      <el-table-column
        label="编号"
        prop="id"
        width="90"
      />
      <el-table-column
        label="内容"
        prop="content"
        min-width="500"
        show-overflow-tooltip
      />
      <el-table-column
        label="序号"
        type="index"
        width="90"
      />
      <el-table-column
        label="状态"
        prop="status"
        width="100"
      >
        <template slot-scope="{ row }">
          <dict-tag
            :type="DICT_TYPE.COMMON_STATUS"
            :value="row.status"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="225"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            @click="$refs.editor.open(scope.row, true)"
          >查看</el-button>
          <el-button
            type="text"
            @click="$refs.editor.open(scope.row)"
          >编辑</el-button>
          <el-button
            type="text"
            @click="toggle(scope.row)"
          >
            {{ scope.row.status === 0 ? '禁用' : '启用' }}
          </el-button>
          <el-button
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <KnowledgeChunkForm
      ref="editor"
      @success="getList"
    />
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
import KnowledgeChunkForm from './KnowledgeChunkForm.vue'
import { KnowledgeChunkApi } from '@/api/ai/knowledge/chunk'
export default {
  name: 'AiKnowledgeChunk',
  components: { KnowledgeChunkForm },
  beforeRouteUpdate(to, from, next) {
    this.queryParams.documentId = to.query.documentId
    this.handleQuery()
    next()
  },
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, documentId: undefined, content: undefined }
    }
  },
  created() {
    this.queryParams.documentId = this.$route.query.documentId ? this.$route.query.documentId : undefined
    this.getList()
  },
  methods: {
    resetSearch() {
      this.queryParams.content = undefined
      this.handleQuery()
    },
    getList() {
      if (!this.queryParams.documentId) {
        this.list = []
        this.total = 0
        this.loading = false
        return
      }
      const id = this.queryParams.documentId
      this.loading = true
      return KnowledgeChunkApi.getKnowledgeChunkPage(this.queryParams)
        .then((response) => {
          if (id !== this.queryParams.documentId) return
          const data = response.data || {}
          this.list = data.list || data.records || []
          this.total = data.total || 0
        })
        .finally(() => {
          if (id === this.queryParams.documentId) this.loading = false
        })
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    goBack() {
      this.$router.back()
    },
    async toggle(row) {
      await KnowledgeChunkApi.updateKnowledgeChunkStatus({ id: row.id, status: row.status === 0 ? 1 : 0 })
      this.getList()
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该分段吗？')
        .then(() => KnowledgeChunkApi.deleteKnowledgeChunk(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
