<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      :model="queryParams"
      inline
      size="small"
    >
      <el-form-item
        label="配置名称"
        prop="name"
      >
        <el-input
          v-model="queryParams.name"
          clearable
          placeholder="请输入配置名称"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="分类"
        prop="category"
      >
        <el-select
          v-model="queryParams.category"
          clearable
          placeholder="请选择分类"
        >
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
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
          placeholder="请选择状态"
        >
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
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
          v-hasPermi="['ai:sensitive-word-config:create']"
          type="success"
          plain
          icon="el-icon-plus"
          @click="$refs.form.open()"
        >新增</el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
    >
      <el-table-column
        label="配置名称"
        prop="name"
        min-width="180"
      >
        <template slot-scope="{ row }">
          <div>{{ row.name }}</div>
          <div
            v-if="row.description"
            class="text-muted"
          >{{ row.description }}</div>
        </template>
      </el-table-column>
      <el-table-column
        label="分类"
        min-width="120"
      >
        <template slot-scope="{ row }"><dict-tag
          :type="DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY"
          :value="row.category"
        /></template>
      </el-table-column>
      <el-table-column
        label="词条数"
        width="90"
      >
        <template slot-scope="{ row }">{{ (row.words || []).length }}</template>
      </el-table-column>
      <el-table-column
        label="命中动作"
        width="110"
      >
        <template slot-scope="{ row }"><dict-tag
          :type="DICT_TYPE.AI_SENSITIVE_WORD_ACTION"
          :value="row.action"
        /></template>
      </el-table-column>
      <el-table-column
        label="替换文本"
        min-width="120"
        show-overflow-tooltip
      >
        <template slot-scope="{ row }">{{ row.action === 2 ? row.replacement : '-' }}</template>
      </el-table-column>
      <el-table-column
        label="状态"
        width="90"
      >
        <template slot-scope="{ row }">
          <el-switch
            :value="row.status"
            :active-value="0"
            :inactive-value="1"
            :disabled="!checkPermi(['ai:sensitive-word-config:update'])"
            @change="handleStatus(row, $event)"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="更新时间"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.updateTime) }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        fixed="right"
        width="130"
      >
        <template slot-scope="{ row }">
          <el-button
            v-hasPermi="['ai:sensitive-word-config:update']"
            type="text"
            @click="$refs.form.open(row.id)"
          >修改</el-button>
          <el-button
            v-hasPermi="['ai:sensitive-word-config:delete']"
            type="text"
            @click="handleDelete(row)"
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
    <sensitive-word-config-form
      ref="form"
      @success="getList"
    />
  </div>
</template>

<script>
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import * as SafetyApi from '@/api/ai/safety'
import SensitiveWordConfigForm from './SensitiveWordConfigForm.vue'

export default {
  name: 'AiSafety',
  components: { SensitiveWordConfigForm },
  data() {
    return {
      loading: false,
      reloadPending: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, name: undefined, category: undefined, status: undefined }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getIntDictOptions,
    checkPermi,
    async getList() {
      if (this.loading) {
        this.reloadPending = true
        return
      }
      this.loading = true
      try {
        const { data } = await SafetyApi.getSensitiveWordConfigPage(this.queryParams)
        if (this.reloadPending) return
        this.list = data.list
        this.total = data.total
      } catch (error) {
        console.error('敏感词配置查询失败:', error)
      } finally {
        this.loading = false
        if (this.reloadPending) {
          this.reloadPending = false
          this.getList()
        }
      }
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.handleQuery()
    },
    async handleStatus(row, status) {
      const action = status === 0 ? '启用' : '停用'
      const tip = status === 1 ? '停用后，已选用此配置的 Agent 将停止过滤，重新启用后恢复。' : ''
      const confirmed = await this.$modal.confirm('确认' + action + '敏感词配置【' + row.name + '】吗？' + tip).then(() => true, () => false)
      if (!confirmed) {
        row.status = status === 0 ? 1 : 0
        return
      }
      try {
        await SafetyApi.updateSensitiveWordConfigStatus(row.id, status)
        this.$modal.msgSuccess(action + '成功')
        this.getList()
      } catch {
        this.getList()
      }
    },
    async handleDelete(row) {
      const confirmed = await this.$modal.confirm('是否确认删除该配置？').then(() => true, () => false)
      if (!confirmed) return
      try {
        await SafetyApi.deleteSensitiveWordConfig(row.id)
        this.$modal.msgSuccess('删除成功')
        if (this.list.length === 1 && this.queryParams.pageNo > 1) this.queryParams.pageNo--
        this.getList()
      } catch {
        // 请求层统一提示错误，保留当前列表状态
      }
    }
  }
}
</script>
