<template>
  <el-dialog
    title="选择会员"
    :visible.sync="visible"
    width="900px"
    append-to-body
  >
    <el-form
      :model="queryParams"
      inline
      size="small"
      @submit.native.prevent
    >
      <el-form-item label="会员昵称">
        <el-input
          v-model="queryParams.nickname"
          clearable
          placeholder="请输入会员昵称"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="会员编号">
        <el-input
          v-model.trim="queryParams.id"
          clearable
          placeholder="请输入会员编号"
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
      row-key="id"
      :highlight-current-row="!multiple"
      @row-click="selectRow"
      @row-dblclick="handleDoubleClick"
    >
      <el-table-column
        width="55"
        align="center"
      >
        <template slot="header">
          <el-checkbox
            v-if="multiple"
            :value="allSelected"
            :indeterminate="!allSelected && list.some(isSelected)"
            @change="togglePage"
          />
        </template>
        <template slot-scope="{ row }">
          <el-checkbox
            v-if="multiple"
            :value="isSelected(row)"
            @change="toggleRow(row, $event)"
          />
          <el-radio
            v-else
            :value="isSelected(row)"
            :label="true"
            @change="selectRow(row)"
          ><span /></el-radio>
        </template>
      </el-table-column>
      <el-table-column
        label="会员编号"
        prop="id"
        align="center"
        width="200"
      />
      <el-table-column
        label="头像"
        align="center"
        width="70"
      >
        <template slot-scope="{ row }"><el-avatar
          :src="row.avatar"
          :size="32"
        /></template>
      </el-table-column>
      <el-table-column
        label="会员昵称"
        prop="nickname"
        show-overflow-tooltip
      />
    </el-table>
    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <div slot="footer">
      <span
        v-if="multiple"
        class="mr10"
      >已选 {{ selectedRows.length }} 位</span>
      <el-button
        type="primary"
        @click="confirmSelect"
      >确 定</el-button>
      <el-button @click="visible = false">取 消</el-button>
    </div>
  </el-dialog>
</template>
<script>
import { getUserSelectPage } from '@/api/member/user'
import { parseId } from '@/utils/id'

export default {
  name: 'MemberUserSelectDialog',
  props: { multiple: Boolean },
  data() {
    return {
      visible: false,
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, id: undefined, nickname: undefined },
      selectedRows: []
    }
  },
  computed: {
    allSelected() {
      return this.list.length > 0 && this.list.every(this.isSelected)
    }
  },
  methods: {
    open(rows = []) {
      this.selectedRows = rows.slice()
      this.visible = true
      this.resetQuery()
    },
    resetQuery() {
      this.queryParams.id = undefined
      this.queryParams.nickname = undefined
      this.handleQuery()
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    async getList() {
      const id = parseId(this.queryParams.id)
      if (this.queryParams.id && !id) return this.$message.warning('请输入有效的会员编号')
      this.loading = true
      const request = getUserSelectPage({ ...this.queryParams, id })
      this.pendingPage = request
      try {
        const { data } = await request
        if (request !== this.pendingPage) return
        this.list = data.list
        this.total = data.total
      } catch (error) {
        if (request === this.pendingPage) {
          this.list = []
          this.total = 0
        }
      } finally {
        if (request === this.pendingPage) this.loading = false
      }
    },
    isSelected(row) {
      return this.selectedRows.some((item) => String(item.id) === String(row.id))
    },
    selectRow(row) {
      if (!this.multiple) this.selectedRows = [row]
    },
    toggleRow(row, checked) {
      if (checked) {
        if (!this.isSelected(row)) this.selectedRows.push(row)
      } else {
        this.selectedRows = this.selectedRows.filter((item) => String(item.id) !== String(row.id))
      }
    },
    togglePage(checked) {
      this.list.forEach((row) => this.toggleRow(row, checked))
    },
    handleDoubleClick(row) {
      if (this.multiple) return this.toggleRow(row, !this.isSelected(row))
      this.selectRow(row)
      this.confirmSelect()
    },
    confirmSelect() {
      if (!this.selectedRows.length) return this.$message.warning('请选择会员')
      this.$emit('selected', this.selectedRows)
      this.visible = false
    }
  }
}
</script>
