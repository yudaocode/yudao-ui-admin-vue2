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
        label="提示词"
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
          <el-image
            v-if="row.picUrl"
            :src="row.picUrl"
            :preview-src-list="[row.picUrl]"
            style="width: 100px"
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
            v-hasPermi="['ai:image:query']"
            type="text"
            size="mini"
            @click="openDetail(scope.row)"
          >
            查看
          </el-button>
          <el-button
            v-hasPermi="['ai:image:update']"
            type="text"
            size="mini"
            :disabled="!scope.row.publicStatus && scope.row.status !== 20"
            @click="togglePublic(scope.row)"
          >
            {{ scope.row.publicStatus ? '取消公开' : '公开' }}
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
import { ImageApi as Api } from '@/api/ai/creation/image'
export default {
  name: 'AiImageManager',
  components: { CreationDetail },
  data() {
    return {
      statusNames: { 10: '进行中', 20: '已完成', 30: '已失败' },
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
    getList() {
      this.loading = true
      return Api.getImagePage(this.queryParams)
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
      await Api.updateImage({ id: row.id, publicStatus })
      this.$modal.msgSuccess('修改成功')
      this.getList()
    }
  }
}
</script>
