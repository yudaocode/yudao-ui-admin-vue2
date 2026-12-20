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
        label="关键字"
        prop="name"
      >
        <el-input
          v-model="queryParams.name"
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
        <el-button
          icon="el-icon-refresh"
          @click="resetQuery"
        >重置</el-button>
        <el-button
          type="primary"
          @click="open()"
        >新增知识库</el-button>
        <el-button @click="$router.push({ name: 'AiKnowledgeMarket' })">知识库市场</el-button>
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
        label="名称"
        prop="name"
        min-width="180"
      />
      <el-table-column
        label="描述"
        prop="description"
        min-width="240"
      />
      <el-table-column
        label="状态"
        prop="status"
        width="100"
      >
        <template slot-scope="{ row }"><dict-tag
          type="common_status"
          :value="row.status"
        /></template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        prop="createTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="380"
        fixed="right"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            @click="open(scope.row.id)"
          >编辑</el-button>
          <el-button
            type="text"
            @click="$router.push({ name: 'AiKnowledgeDocument', query: { knowledgeId: scope.row.id } })"
          >
            文档
          </el-button>
          <el-button
            type="text"
            @click="$router.push({ name: 'AiKnowledgeRetrieval', query: { knowledgeId: scope.row.id } })"
          >
            召回测试
          </el-button>
          <el-button
            type="text"
            @click="rebuild(scope.row.id)"
          >重建索引</el-button>
          <el-button
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-dialog
      :visible.sync="visible"
      :title="form.id ? '编辑知识库' : '新增知识库'"
    >
      <el-form label-width="100px">
        <el-form-item
          label="名称"
          required
        ><el-input
          v-model="form.name"
          maxlength="100"
        /></el-form-item>
        <el-form-item label="描述"><el-input
          v-model="form.description"
          type="textarea"
        /></el-form-item>
        <el-form-item
          label="向量模型"
          required
        >
          <model-select
            v-model="form.embeddingModelId"
            :type="5"
          />
        </el-form-item>
        <el-form-item label="重排模型">
          <model-select
            v-model="form.rerankModelId"
            :type="6"
            clearable
          />
        </el-form-item>
        <el-form-item label="检索模式">
          <el-select v-model="form.retrievalMode">
            <el-option
              label="向量"
              value="VECTOR"
            />
            <el-option
              label="关键词"
              value="KEYWORD"
            />
            <el-option
              label="混合"
              value="HYBRID"
            />
          </el-select>
        </el-form-item>
        <el-form-item
          v-if="form.searchConfig"
          label="返回数量"
        >
          <el-input-number
            v-model="form.searchConfig.topK"
            :min="1"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="form.status"
            :active-value="0"
            :inactive-value="1"
          />
        </el-form-item>
      </el-form>
      <template slot="footer">
        <el-button @click="visible = false">取消</el-button>
        <el-button
          :loading="saving"
          type="primary"
          @click="save"
        >保存</el-button>
      </template>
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
import ModelSelect from '@/views/ai/model/components/ModelSelect.vue'
import { KnowledgeApi as Api } from '@/api/ai/knowledge'
export default {
  name: 'AiKnowledgeMy',
  components: { ModelSelect },
  data() {
    return {
      loading: false,
      visible: false,
      saving: false,
      form: {},
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, name: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    async open(id) {
      this.form = id
        ? (await Api.getKnowledge(id)).data
        : { name: '', status: 0, retrievalMode: 'VECTOR', searchConfig: { topK: 5 }}
      this.visible = true
    },
    async save() {
      if (!this.form.name?.trim() || !this.form.embeddingModelId) {
        return this.$message.warning('请填写名称并选择向量模型')
      }
      this.saving = true
      try {
        await (this.form.id ? Api.updateKnowledgeMy : Api.createKnowledgeMy)(this.form)
        this.visible = false
        this.getList()
      } finally {
        this.saving = false
      }
    },
    async rebuild(id) {
      if (
        await this.$confirm('确认重建该知识库索引？')
          .then(() => true)
          .catch(() => false)
      ) {
        await Api.rebuildKnowledgeIndex(id)
        this.$message.success('已提交重建任务')
      }
    },
    getList() {
      this.loading = true
      return Api.getKnowledgeMyPage(this.queryParams)
        .then((res) => {
          const data = res.data || {}
          this.list = data.list || data.records || (Array.isArray(data) ? data : [])
          this.total = data.total || this.list.length
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    resetQuery() {
      this.$refs.queryForm.resetFields()
      this.handleQuery()
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该数据吗？')
        .then(() => Api.deleteKnowledgeMy(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
