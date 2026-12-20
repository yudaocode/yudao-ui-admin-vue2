<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      :inline="true"
      :model="queryParams"
      size="small"
      @submit.native.prevent
    >
      <el-form-item
        label="名称"
        prop="name"
      >
        <el-input
          v-model="queryParams.name"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="脚本类型"
        prop="type"
      >
        <el-select
          v-model="queryParams.type"
          clearable
        >
          <el-option
            label="Spring Bean"
            :value="1"
          />
          <el-option
            label="Groovy"
            :value="2"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        label="状态"
        prop="status"
      >
        <el-select
          v-model="queryParams.status"
          clearable
        >
          <el-option
            label="开启"
            :value="0"
          />
          <el-option
            label="关闭"
            :value="1"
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
          v-hasPermi="['ai:hook:create']"
          plain
          type="primary"
          icon="el-icon-plus"
          @click="$refs.form.open()"
        >
          新增
        </el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
    >
      <el-table-column
        prop="name"
        label="Hook 名称"
        min-width="180"
      />
      <el-table-column label="脚本类型">
        <template slot-scope="{ row }">{{ row.type === 1 ? 'Spring Bean' : 'Groovy' }}</template>
      </el-table-column>
      <el-table-column
        prop="className"
        label="内置类名"
        min-width="160"
        show-overflow-tooltip
      />
      <el-table-column
        prop="description"
        label="说明"
        min-width="180"
        show-overflow-tooltip
      />
      <el-table-column
        prop="agentCount"
        label="关联 Agent"
      />
      <el-table-column label="状态">
        <template slot-scope="{ row }">
          <el-switch
            :value="row.status"
            :active-value="0"
            :inactive-value="1"
            :disabled="!checkPermi(['ai:hook:update'])"
            @change="handleStatus(row, $event)"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="150"
      >
        <template slot-scope="{ row }">
          <template v-if="row.type === 2">
            <el-button
              v-hasPermi="['ai:hook:update']"
              type="text"
              size="mini"
              @click="$refs.form.open(row.id)"
            >
              修改
            </el-button>
            <el-button
              v-hasPermi="['ai:hook:delete']"
              type="text"
              size="mini"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
          <span v-else>内置只读</span>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <hook-form
      ref="form"
      @success="getList"
    />
  </div>
</template>
<script>
import { checkPermi } from '@/utils/permission'
import { getHookPage, updateHookStatus, deleteHook } from '@/api/ai/hook'
import HookForm from './HookForm.vue'
export default {
  name: 'AiHook',
  components: { HookForm },
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      queryParams: { name: undefined, status: undefined, type: undefined, pageNo: 1, pageSize: 10 }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    checkPermi,
    async getList() {
      this.loading = true
      try {
        const { data } = await getHookPage(this.queryParams)
        this.list = data.list || []
        this.total = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    resetQuery() {
      this.$refs.queryForm.resetFields()
      this.handleQuery()
    },
    async handleStatus(row, status) {
      if (
        !(await this.$modal
          .confirm('确认' + (status === 0 ? '开启' : '关闭') + ' Hook「' + row.name + '」吗？')
          .catch(() => false))
      ) {
        return
      }
      await updateHookStatus(row.id, status)
      this.$modal.msgSuccess('修改成功')
      this.getList()
    },
    async handleDelete(row) {
      if (!(await this.$modal.confirm('确认删除 Hook「' + row.name + '」吗？').catch(() => false))) {
        return
      }
      await deleteHook(row.id)
      this.$modal.msgSuccess('删除成功')
      this.getList()
    }
  }
}
</script>
