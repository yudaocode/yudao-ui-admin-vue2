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
        label="作者"
        prop="userNickname"
        min-width="180"
      />
      <el-table-column
        label="提示词"
        prop="prompt"
        min-width="240"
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
      <el-table-column label="类型">
        <template slot-scope="{ row }">
          {{ ['', '视频生成', '数字人口播', '动作模仿'][row.type] || '-' }}
        </template>
      </el-table-column>
      <el-table-column
        label="模型"
        prop="model"
      />
      <el-table-column
        label="时长（秒）"
        prop="duration"
      />
      <el-table-column
        label="操作"
        width="145"
      >
        <template slot-scope="{ row }">
          <el-button
            type="text"
            @click="showVideo(row)"
          >详情</el-button>
          <el-button
            type="text"
            @click="showVideo(row, true)"
          >做同款</el-button>
        </template>
      </el-table-column>
    </el-table>
    <creation-detail
      ref="detail"
      staged
    />
    <creation-generate-dialog
      ref="generate"
      title="做同款"
      kind="video"
      :generate="generate"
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
import CreationDetail from '../../CreationDetail.vue'
import CreationGenerateDialog from '../../CreationGenerateDialog.vue'
import { VideoApi } from '@/api/ai/creation/video'
export default {
  name: 'AiVideoMarket',
  components: { CreationDetail, CreationGenerateDialog },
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
    this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
  },
  beforeDestroy() {
    this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
  },
  methods: {
    async showVideo(row, same = false) {
      const { data } = await VideoApi.getVideoDetail(row.id)
      if (!data) return
      if (same) await this.$refs.generate.open(data)
      else this.$refs.detail.open(data)
    },
    async generate(data) {
      await VideoApi.generateVideo(data)
      this.$modal.msgSuccess('已提交生成')
      this.$router.push('/ai/creation/video')
    },
    getList() {
      this.loading = true
      return VideoApi.getVideoMarketPage(this.queryParams)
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
    }
  }
}
</script>
