<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      :model="queryParams"
      :inline="true"
      size="small"
      @submit.native.prevent
    >
      <el-form-item>
        <el-button
          type="success"
          icon="el-icon-plus"
          @click="openGenerate"
        >生成ASR</el-button>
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
        label="音频文件"
        prop="fileName"
        min-width="180"
      />
      <el-table-column
        label="识别结果"
        prop="originalText"
        min-width="240"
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
        width="150"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            @click="viewResult(scope.row)"
          >查看</el-button>
          <el-button
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <CreationDetail
      ref="detail"
      @success="getList"
    />
    <Pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <creation-generate-dialog
      ref="generate"
      title="生成ASR"
      kind="asr"
      :generate="generate"
    />
  </div>
</template>
<script>
import CreationDetail from '../../CreationDetail.vue'
import { AsrApi } from '@/api/ai/creation/asr'
import CreationGenerateDialog from '@/views/ai/creation/CreationGenerateDialog.vue'
export default {
  name: 'AiAsr',
  components: { CreationDetail, CreationGenerateDialog },
  data() {
    return {
      statusNames: { 10: '进行中', 20: '已完成', 30: '已失败' },
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10 }
    }
  },
  deactivated() {
    this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
    this.paused = true
    clearTimeout(this.timer)
  },
  beforeDestroy() {
    this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
    this.paused = true
    clearTimeout(this.timer)
  },
  activated() {
    if (this.paused) {
      this.paused = false
      this.getList()
    }
  },
  created() {
    this.getList()
  },
  methods: {
    async viewResult(row) {
      const { data } = await AsrApi.getAsrMy(row.id)
      if (data) this.$refs.detail.open(data)
    },
    openGenerate() {
      this.$refs.generate.open()
    },
    generate(data) {
      return AsrApi.recognizeAsr(data).then(() => {
        this.$modal.msgSuccess('已提交生成')
        this.getList()
      })
    },
    getList(quiet = false) {
      clearTimeout(this.timer)
      const query = this.queryParams
      const page = query.pageNo
      const size = query.pageSize
      const current = () =>
        !this._isDestroyed && query === this.queryParams && page === query.pageNo && size === query.pageSize
      if (quiet !== true) {
        this.loading = true
        this.pollFailures = 0
      }
      return AsrApi.getAsrMyPage(query, quiet === true)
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
        .confirm('确认删除该作品吗？')
        .then(() => AsrApi.deleteAsrMy(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
