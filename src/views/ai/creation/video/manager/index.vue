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
        label="视频名称"
        prop="prompt"
        min-width="180"
      />
      <el-table-column
        label="模型"
        prop="model"
        min-width="140"
      />
      <el-table-column
        label="作品"
        min-width="260"
      >
        <template slot-scope="{ row }">
          <video
            v-if="row.videoUrl"
            :poster="row.coverUrl"
            controls
            preload="none"
            :src="row.videoUrl"
            width="240"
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
            v-hasPermi="['ai:video:query']"
            type="text"
            size="mini"
            @click="openDetail(scope.row)"
          >
            查看
          </el-button>
          <el-button
            v-hasPermi="['ai:video:update']"
            type="text"
            size="mini"
            :disabled="!scope.row.publicStatus && scope.row.status !== 40"
            @click="togglePublic(scope.row)"
          >
            {{ scope.row.publicStatus ? '取消公开' : '公开' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <creation-detail
      ref="detail"
      staged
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
import CreationDetail from '@/views/ai/creation/CreationDetail.vue'
import { VideoApi as Api } from '@/api/ai/creation/video'
export default {
  name: 'AiVideoManager',
  components: { CreationDetail },
  data() {
    return {
      statusNames: { 10: '待处理', 20: '生成中', 30: '转存中', 40: '已完成', 50: '已失败' },
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, prompt: undefined }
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
      return Api.getVideoPage(this.queryParams)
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
    async togglePublic(row) {
      const publicStatus = !row.publicStatus
      const ok = await this.$modal
        .confirm('确认' + (publicStatus ? '公开' : '取消公开') + '该作品吗？')
        .then(() => true)
        .catch(() => false)
      if (!ok) return
      await Api.updateVideo({ id: row.id, publicStatus })
      this.$modal.msgSuccess('修改成功')
      this.getList()
    }
  }
}
</script>
