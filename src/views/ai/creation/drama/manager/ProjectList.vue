<template>
  <div>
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
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
    >
      <el-table-column
        prop="id"
        label="编号"
        width="100"
      />
      <el-table-column
        prop="name"
        label="项目名称"
        min-width="180"
      />
      <el-table-column
        prop="userNickname"
        label="用户"
        width="120"
      />
      <el-table-column
        prop="status"
        label="项目状态"
        width="110"
      >
        <template slot-scope="{ row }">
          {{ { 10: '草稿', 20: '剧本已修改', 30: '分镜已就绪' }[row.status] || '-' }}
        </template>
      </el-table-column>
      <el-table-column
        prop="composeStatus"
        label="成片状态"
        width="110"
      >
        <template slot-scope="{ row }">
          {{
            { 10: '待处理', 20: '生成中', 30: '转存中', 40: '已完成', 50: '已失败' }[row.composeStatus] || '-'
          }}
        </template>
      </el-table-column>
      <el-table-column
        prop="createTime"
        label="创建时间"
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
            v-hasPermi="['ai:drama:update']"
            type="text"
            :disabled="!scope.row.publicStatus && scope.row.composeStatus !== 40"
            @click="togglePublic(scope.row)"
          >
            {{ scope.row.publicStatus ? '不公开' : '公开' }}
          </el-button>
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
import { DramaProjectApi } from '@/api/ai/creation/drama/project'
export default {
  name: 'AiDramaProjectList',
  data() {
    return { loading: false, list: [], total: 0, queryParams: { pageNo: 1, pageSize: 10, name: undefined }}
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      return DramaProjectApi.getProjectPage(this.queryParams)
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
    async togglePublic(row) {
      if (
        !(await this.$confirm('确认修改短剧公开状态？')
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      return DramaProjectApi.updateProjectPublicStatus(row.id, !row.publicStatus).then(() => {
        this.$modal.msgSuccess('操作成功')
        this.getList()
      })
    }
  }
}
</script>
