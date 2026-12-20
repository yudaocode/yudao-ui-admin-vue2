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
        prop="fileName"
      >
        <el-input
          v-model="queryParams.fileName"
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
        label="ASR 记录"
        prop="fileName"
        min-width="180"
      />
      <el-table-column
        label="识别结果"
        prop="originalText"
        min-width="200"
        show-overflow-tooltip
      />
      <el-table-column
        label="模型"
        prop="model"
        min-width="140"
      />
      <el-table-column
        label="作品"
        min-width="320"
      >
        <template slot-scope="{ row }">
          <audio
            v-if="row.audioUrl"
            controls
            preload="none"
            :src="row.audioUrl"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="状态"
        prop="status"
        width="110"
      >
        <template slot-scope="{ row }">
          <span :title="row.errorMessage">{{ statusNames[row.status] || row.status }}</span>
        </template>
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
        width="100"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['ai:asr:query']"
            type="text"
            size="mini"
            @click="openDetail(scope.row)"
          >
            查看
          </el-button>
          <el-button
            v-hasPermi="['ai:asr:delete']"
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <creation-detail ref="detail" />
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
import CreationDetail from '@/views/ai/creation/CreationDetail.vue'
import { AsrApi as Api } from '@/api/ai/creation/asr'
export default {
  name: 'AiAsrManager',
  components: { CreationDetail },
  data() {
    return {
      statusNames: { 10: '进行中', 20: '已完成', 30: '已失败' },
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, fileName: undefined }
    }
  },
  created() {
    this.getList()
  },
  deactivated() {
    this.pauseMedia()
  },
  beforeDestroy() {
    this.pauseMedia()
  },
  methods: {
    pauseMedia() {
      this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
    },
    getList() {
      this.loading = true
      return Api.getAsrPage(this.queryParams)
        .then((response) => {
          const data = response.data || {}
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
    resetQuery() {
      this.$refs.queryForm.resetFields()
      this.handleQuery()
    },
    openDetail(row) {
      this.$refs.detail.open(row)
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该数据吗？')
        .then(() => Api.deleteAsr(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
