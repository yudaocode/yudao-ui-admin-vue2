<template>
  <div>
    <el-form
      :inline="true"
      :model="queryParams"
      @submit.native.prevent="handleQuery"
    >
      <el-form-item label="项目编号">
        <el-input
          v-model="queryParams.projectId"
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
        prop="projectName"
        label="项目"
        min-width="160"
      />
      <el-table-column
        prop="type"
        label="类型"
        width="120"
      >
        <template slot-scope="{ row }">
          {{ getDictDataLabel('ai_drama_task_type', row.type) || '-' }}
        </template>
      </el-table-column>
      <el-table-column
        prop="status"
        label="状态"
        width="110"
      >
        <template slot-scope="{ row }">
          {{ { 10: '待处理', 20: '生成中', 30: '转存中', 40: '已完成', 50: '已失败' }[row.status] || '-' }}
        </template>
      </el-table-column>
      <el-table-column
        prop="title"
        label="名称"
        min-width="160"
      />
      <el-table-column
        prop="errorMessage"
        label="失败原因"
        min-width="220"
        show-overflow-tooltip
      />
      <el-table-column
        label="操作"
        width="220"
      >
        <template slot-scope="{ row }">
          <div v-hasPermi="['ai:drama:task']">
            <el-button
              v-if="row.status === 50"
              type="text"
              @click="act(row, 'resubmitTask', '重新提交')"
            >
              重新提交
            </el-button>
            <el-button
              v-if="row.type === 4 && [20, 30].includes(row.status)"
              type="text"
              @click="act(row, 'syncTask', '同步状态')"
            >
              同步状态
            </el-button>
            <el-button
              v-if="[10, 20, 30].includes(row.status)"
              type="text"
              @click="act(row, 'updateTaskFail', '标记失败')"
            >
              标记失败
            </el-button>
          </div>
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
import { DramaTaskApi } from '@/api/ai/creation/drama/task'
export default {
  name: 'AiDramaTaskList',
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, projectId: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    async act(row, action, label) {
      if (
        !(await this.$confirm('确定要' + label + '吗？')
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      await DramaTaskApi[action](row.type, row.id)
      this.getList()
    },
    getList() {
      this.loading = true
      return DramaTaskApi.getTaskPage(this.queryParams)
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
      this.queryParams.projectId = undefined
      this.handleQuery()
    }
  }
}
</script>
