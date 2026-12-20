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
        label="提示词"
        prop="prompt"
      >
        <el-input
          v-model="queryParams.prompt"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          icon="el-icon-search"
          @click="handleQuery"
        >搜索</el-button>
        <el-button @click="resetSearch">重置</el-button>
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
        label="提示词"
        prop="prompt"
        min-width="260"
        show-overflow-tooltip
      />
      <el-table-column
        label="模型"
        prop="model"
        width="160"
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
        width="155"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            :disabled="!scope.row.generatedContent"
            @click="
              preview = scope.row.generatedContent
              visible = true
            "
          >
            预览
          </el-button>
          <el-button
            v-hasPermi="['ai:mind-map:delete']"
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-dialog
      title="思维导图"
      :visible.sync="visible"
      width="80%"
      append-to-body
    >
      <div
        v-if="visible"
        style="height: 65vh; display: flex"
      >
        <mind-map-right
          :generated-content="preview"
          :is-end="true"
          :is-start="false"
          :is-generating="false"
        />
      </div>
    </el-dialog>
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
import MindMapRight from '@/views/ai/mindmap/index/components/Right.vue'
import { MindMapApi } from '@/api/ai/creation/mindmap'
export default {
  name: 'AiMindMapManager',
  components: { MindMapRight },
  data() {
    return {
      preview: '',
      visible: false,
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, prompt: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    resetSearch() {
      this.queryParams.prompt = undefined
      this.handleQuery()
    },
    getList() {
      this.loading = true
      return MindMapApi.getMindMapPage(this.queryParams)
        .then((res) => {
          const data = res.data || {}
          this.list = data.list || data.records || []
          this.total = data.total || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该导图吗？')
        .then(() => MindMapApi.deleteMindMap(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
