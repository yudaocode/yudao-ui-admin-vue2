<template>
  <div class="app-container">
    <!-- 搜索工作栏 -->
    <el-form
      v-show="showSearch"
      ref="queryForm"
      :model="queryParams"
      size="small"
      :inline="true"
      label-width="68px"
    >
      <el-form-item
        label="名字"
        prop="name"
      >
        <el-input
          v-model="queryParams.name"
          placeholder="请输入名字"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="父级编号"
        prop="parentId"
      >
        <el-input
          v-model="queryParams.parentId"
          placeholder="请输入父级编号"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="创建时间"
        prop="createTime"
      >
        <el-date-picker
          v-model="queryParams.createTime"
          style="width: 240px"
          value-format="yyyy-MM-dd HH:mm:ss"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="['00:00:00', '23:59:59']"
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

    <!-- 操作工具栏 -->
    <el-row
      :gutter="10"
      class="mb8"
    >
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['infra:demo02-category:create']"
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="openForm(undefined)"
        >新增</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['infra:demo02-category:export']"
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          :loading="exportLoading"
          @click="handleExport"
        >导出</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="danger"
          plain
          icon="el-icon-sort"
          size="mini"
          @click="toggleExpandAll"
        >
          展开/折叠
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['infra:demo02-category:delete']"
          type="danger"
          plain
          icon="el-icon-delete"
          size="mini"
          :disabled="isEmpty(checkedIds)"
          @click="handleDeleteBatch"
        >
          批量删除
        </el-button>
      </el-col>
      <right-toolbar
        :show-search.sync="showSearch"
        @queryTable="getList"
      />
    </el-row>

    <el-table
      v-if="refreshTable"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      row-key="id"
      :default-expand-all="isExpandAll"
      :tree-props="{children: 'children', hasChildren: 'hasChildren'}"
      @selection-change="handleRowCheckboxChange"
    >
      <el-table-column
        type="selection"
        width="55"
      />
      <el-table-column
        label="编号"
        align="center"
        prop="id"
      />
      <el-table-column
        label="名字"
        align="center"
        prop="name"
      />
      <el-table-column
        label="父级编号"
        align="center"
        prop="parentId"
      />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
      >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.createTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        align="center"
        class-name="small-padding fixed-width"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['infra:demo02-category:update']"
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="openForm(scope.row.id)"
          >修改</el-button>
          <el-button
            v-hasPermi="['infra:demo02-category:delete']"
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 对话框(添加 / 修改) -->
    <Demo02CategoryForm
      ref="formRef"
      @success="getList"
    />
  </div>
</template>

<script>
import * as Demo02CategoryApi from '@/api/infra/demo/demo02'
import Demo02CategoryForm from './Demo02CategoryForm.vue'
export default {
  name: 'Demo02Category',
  components: {
    Demo02CategoryForm
  },
  data() {
    return {
      // 遮罩层
      loading: true,
      // 导出遮罩层
      exportLoading: false,
      // 显示搜索条件
      showSearch: true,
      // 示例分类列表
      list: [],
      // 是否展开，默认全部展开
      isExpandAll: true,
      // 重新渲染表格状态
      refreshTable: true,
      // 选中行
      currentRow: {},
      // 查询参数
      queryParams: {
        name: null,
        parentId: null,
        createTime: []
      },
      checkedIds: []
    }
  },
  created() {
    this.getList()
  },
  methods: {
    /** 查询列表 */
    async getList() {
      try {
        this.loading = true
        const res = await Demo02CategoryApi.getDemo02CategoryList(this.queryParams)
        this.list = this.handleTree(res.data, 'id', 'parentId')
      } finally {
        this.loading = false
      }
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm('queryForm')
      this.handleQuery()
    },
    /** 添加/修改操作 */
    openForm(id) {
      this.$refs['formRef'].open(id)
    },
    /** 删除按钮操作 */
    async handleDelete(row) {
      const id = row.id
      await this.$modal.confirm('是否确认删除示例分类编号为"' + id + '"的数据项?')
      try {
        await Demo02CategoryApi.deleteDemo02Category(id)
        await this.getList()
        this.$modal.msgSuccess('删除成功')
      } catch {
        // 取消操作或请求失败时保留当前状态
      }
    },
    /** 导出按钮操作 */
    async handleExport() {
      await this.$modal.confirm('是否确认导出所有示例分类数据项?')
      try {
        this.exportLoading = true
        const res = await Demo02CategoryApi.exportDemo02Category(this.queryParams)
        this.$download.excel(res, '示例分类.xls')
      } catch {
        // 取消操作或请求失败时保留当前状态
      } finally {
        this.exportLoading = false
      }
    },
    /** 展开/折叠操作 */
    toggleExpandAll() {
      this.refreshTable = false
      this.isExpandAll = !this.isExpandAll
      this.$nextTick(function() {
        this.refreshTable = true
      })
    },
    handleRowCheckboxChange(val) {
      this.checkedIds = val.map(item => item.id)
    },
    handleDeleteBatch() {
      this.$modal.confirm('是否确认删除选中的示例分类数据项?').then(async() => {
        try {
          await Promise.all(this.checkedIds.map((id) => Demo02CategoryApi.deleteDemo02Category(id)))
          this.checkedIds = []
          await this.getList()
          this.$modal.msgSuccess('删除成功')
        } catch {
        // 取消操作或请求失败时保留当前状态
        }
      })
    }
  }
}
</script>
