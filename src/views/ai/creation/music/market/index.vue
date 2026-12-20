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
        prop="title"
      >
        <el-input
          v-model="queryParams.title"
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
        label="标题"
        prop="title"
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
    </el-table>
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
import { MusicApi } from '@/api/ai/creation/music'
export default {
  name: 'AiMusicMarket',
  data() {
    return {
      statusNames: { 10: '待处理', 20: '生成中', 30: '转存中', 40: '已完成', 50: '已失败' },
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, title: undefined }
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
    getList() {
      this.loading = true
      return MusicApi.getMusicMarketPage(this.queryParams)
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
