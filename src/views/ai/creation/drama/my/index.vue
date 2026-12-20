<template>
  <div class="app-container">
    <el-form
      :inline="true"
      :model="queryParams"
      @submit.native.prevent="handleQuery"
    >
      <el-form-item label="项目名称">
        <el-input
          v-model="queryParams.name"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          @click="handleQuery"
        >搜索</el-button>
        <el-button @click="resetQuery">重置</el-button>
        <el-button
          type="primary"
          @click="openForm()"
        >新建项目</el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
    >
      <el-table-column
        prop="name"
        label="项目名称"
        min-width="200"
      />
      <el-table-column
        prop="status"
        label="项目状态"
        width="120"
      >
        <template slot-scope="{ row }">
          {{ { 10: '草稿', 20: '剧本已修改', 30: '分镜已就绪' }[row.status] || '-' }}
        </template>
      </el-table-column>
      <el-table-column
        prop="composeStatus"
        label="成片状态"
        width="120"
      >
        <template slot-scope="{ row }">
          {{
            { 10: '待处理', 20: '生成中', 30: '转存中', 40: '已完成', 50: '已失败' }[row.composeStatus] || '-'
          }}
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="150"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            @click="openForm(scope.row.id)"
          >编辑</el-button>
          <el-button
            type="text"
            @click="handleDelete(scope.row.id)"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
  </div>
</template>
<script>
import { DramaProjectApi as Api } from '@/api/ai/creation/drama/project'
export default {
  name: 'AiDramaMy',
  data() {
    return { loading: false, list: [], total: 0, queryParams: { pageNo: 1, pageSize: 10, name: undefined }}
  },
  deactivated() {
    this.refreshOnReturn = true
  },
  activated() {
    if (this.refreshOnReturn) {
      this.refreshOnReturn = false
      this.getList()
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      return Api.getProjectMyPage(this.queryParams)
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
      this.handleQuery()
    },
    openForm(id) {
      this.$router.push({
        name: id ? 'AiDramaProject' : 'AiDramaProjectCreate',
        params: id ? { id } : undefined
      })
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该项目吗？')
        .then(() => Api.deleteProjectMy(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
