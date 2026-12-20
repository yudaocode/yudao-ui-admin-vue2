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
        prop="keyword"
      >
        <el-input
          v-model="queryParams.keyword"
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
        label="名称"
        prop="name"
        min-width="180"
      />
      <el-table-column
        label="画风"
        prop="style"
        min-width="240"
      />
      <el-table-column
        label="时长"
        prop="composeDuration"
        width="100"
      />
      <el-table-column
        label="更新时间"
        prop="updateTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.updateTime) || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作">
        <template slot-scope="{ row }">
          <el-button
            type="text"
            @click="$refs.detail.open(row.id)"
          >播放</el-button>
        </template>
      </el-table-column>
    </el-table>
    <PublicDetail ref="detail" />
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
import PublicDetail from '../project/components/PublicDetail.vue'
import { DramaProjectApi } from '@/api/ai/creation/drama/project'
export default {
  name: 'AiDramaMarket',
  components: { PublicDetail },
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, keyword: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      return DramaProjectApi.getProjectMarketPage(this.queryParams)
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
