<template>
  <div>
    <el-form
      :model="queryParams"
      :inline="true"
      @submit.native.prevent
    >
      <el-form-item label="项目名称">
        <el-input
          v-model="queryParams.name"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="项目状态">
        <el-select
          v-model="queryParams.status"
          clearable
        >
          <el-option
            v-for="(label, value) in statuses"
            :key="value"
            :label="label"
            :value="Number(value)"
          />
        </el-select>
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
          plain
          icon="el-icon-plus"
          @click="$emit('create')"
        >新建项目</el-button>
        <el-button @click="$emit('market')">短剧市场</el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
      stripe
      :show-overflow-tooltip="true"
    >
      <el-table-column
        label="项目名称"
        prop="name"
        min-width="180"
      >
        <template slot-scope="scope">
          <el-link
            type="primary"
            @click="$emit('edit', scope.row.id)"
          >{{ scope.row.name }}</el-link>
        </template>
      </el-table-column>
      <el-table-column
        label="画风"
        prop="style"
        width="100"
      />
      <el-table-column
        label="画幅"
        prop="composeAspectRatio"
        width="90"
      />
      <el-table-column
        label="项目状态"
        prop="status"
        width="110"
      >
        <template slot-scope="{ row }">{{ statuses[row.status] || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="镜头视频"
        width="100"
      >
        <template slot-scope="scope">
          {{ scope.row.storyboardSuccessCount || 0 }} / {{ scope.row.storyboardCount || 0 }}
        </template>
      </el-table-column>
      <el-table-column
        label="成片"
        prop="composeStatus"
        width="100"
      >
        <template slot-scope="{ row }">
          {{
            { 10: '待处理', 20: '生成中', 30: '转存中', 40: '已完成', 50: '已失败' }[row.composeStatus] || '-'
          }}
        </template>
      </el-table-column>
      <el-table-column
        label="更新时间"
        prop="updateTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.updateTime) || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="120"
        fixed="right"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            @click="$emit('edit', scope.row.id)"
          >编辑</el-button>
          <el-button
            type="text"
            class="text-danger"
            @click="handleDelete(scope.row.id)"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
  </div>
</template>

<script>
import { DramaProjectApi } from '@/api/ai/creation/drama/project'

export default {
  name: 'AiDramaMyList',
  data() {
    return {
      statuses: { 10: '草稿', 20: '剧本已修改', 30: '分镜已就绪' },
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, name: undefined, status: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      return DramaProjectApi.getProjectMyPage(this.queryParams)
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
    resetQuery() {
      this.queryParams.name = undefined
      this.queryParams.status = undefined
      this.handleQuery()
    },
    handleDelete(id) {
      this.$modal
        .confirm('删除后剧本、资产、分镜一并删除，是否继续？')
        .then(() => DramaProjectApi.deleteProjectMy(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
