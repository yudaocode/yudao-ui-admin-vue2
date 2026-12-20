<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      inline
      size="small"
      :model="queryParams"
      @submit.native.prevent="handleQuery"
    >
      <el-form-item
        label="工具名称"
        prop="name"
      >
        <el-input
          v-model="queryParams.name"
          clearable
        />
      </el-form-item>
      <el-form-item
        label="分类"
        prop="category"
      >
        <el-input
          v-model="queryParams.category"
          clearable
        />
      </el-form-item>
      <el-form-item
        label="类型"
        prop="type"
      >
        <el-select
          v-model="queryParams.type"
          clearable
        >
          <el-option
            v-for="(label, i) in types"
            :key="label"
            :value="i + 1"
            :label="label"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        v-if="mode !== 'market'"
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
      <el-form-item
        v-if="mode === 'manager'"
        label="是否公开"
        prop="publicStatus"
      >
        <el-select
          v-model="queryParams.publicStatus"
          clearable
        >
          <el-option
            label="公开"
            :value="true"
          />
          <el-option
            label="不公开"
            :value="false"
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
        <template v-if="mode === 'my'">
          <el-button
            v-hasPermi="['ai:tool:create']"
            plain
            type="primary"
            icon="el-icon-plus"
            @click="$refs.form.open()"
          >
            新增
          </el-button>
          <el-button @click="$router.push({ name: 'AiToolMarket' })">工具市场</el-button>
        </template>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
    >
      <el-table-column
        label="工具名称"
        prop="name"
        min-width="160"
      />
      <el-table-column
        label="标识"
        prop="code"
        min-width="130"
      />
      <el-table-column
        label="分类"
        prop="category"
      />
      <el-table-column label="类型">
        <template slot-scope="{ row }">{{ types[row.type - 1] }}</template>
      </el-table-column>
      <el-table-column
        label="描述"
        prop="description"
        min-width="180"
        show-overflow-tooltip
      />
      <el-table-column
        label="版本"
        prop="version"
      />
      <el-table-column
        v-if="mode !== 'market'"
        label="状态"
      >
        <template slot-scope="{ row }">{{ row.status === 0 ? '开启' : '关闭' }}</template>
      </el-table-column>
      <el-table-column
        v-if="mode !== 'market'"
        label="关联 Agent"
        min-width="120"
        show-overflow-tooltip
      >
        <template slot-scope="{ row }">{{ (row.agentNames || []).join('、') }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="155"
      >
        <template slot-scope="{ row }">
          <template v-if="mode === 'my'">
            <el-button
              v-hasPermi="['ai:tool:update']"
              type="text"
              size="mini"
              @click="$refs.form.open(row.id)"
            >
              修改
            </el-button>
            <el-button
              v-hasPermi="['ai:tool:delete']"
              type="text"
              size="mini"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
          <template v-else-if="mode === 'manager'">
            <el-button
              v-hasPermi="['ai:tool:query']"
              type="text"
              size="mini"
              @click="preview(row)"
            >
              查看
            </el-button>
            <el-button
              v-hasPermi="['ai:tool:public']"
              type="text"
              size="mini"
              @click="handlePublic(row)"
            >
              {{ row.publicStatus ? '取消公开' : '公开' }}
            </el-button>
          </template>
          <el-button
            v-else
            type="text"
            size="mini"
            @click="preview(row)"
          >查看</el-button>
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
    <tool-form
      v-if="mode === 'my'"
      ref="form"
      @success="getList"
    />
    <el-dialog
      :title="detail.name"
      :visible.sync="visible"
      append-to-body
    >
      <p>{{ detail.code }} · {{ detail.version }}</p>
      <p>{{ detail.description }}</p>
      <p>调用前确认：{{ detail.needConfirm ? '是' : '否' }}</p>

      <p v-if="detail.beanName">Bean 名称：{{ detail.beanName }}</p>
      <pre v-if="detail.scriptCode">{{ detail.scriptCode }}</pre>
      <h4>入参 Schema</h4>
      <pre>{{ detail.inputSchema || '-' }}</pre>
      <h4>出参 Schema</h4>
      <pre>{{ detail.outputSchema || '-' }}</pre>
    </el-dialog>
  </div>
</template>
<script>
import * as ToolApi from '@/api/ai/tool'
import ToolForm from './ToolForm.vue'
export default {
  name: 'AiToolList',
  components: { ToolForm },
  props: { mode: { type: String, required: true }},
  data() {
    return {
      types: ['Spring Bean', 'Groovy', 'JavaScript'],
      queryParams: {
        name: undefined,
        category: undefined,
        type: undefined,
        status: undefined,
        publicStatus: undefined,
        pageNo: 1,
        pageSize: 10
      },
      loading: false,
      list: [],
      total: 0,
      detail: {},
      visible: false
    }
  },
  created() {
    this.getList()
  },
  methods: {
    async getList() {
      this.loading = true
      try {
        const api = {
          manager: ToolApi.getToolPage,
          market: ToolApi.getToolMarketPage,
          my: ToolApi.getToolMyPage
        }
        const { data } = await api[this.mode](this.queryParams)
        this.list = data?.list || []
        this.total = data?.total || 0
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
    async preview(row) {
      const detail = this.mode === 'manager' ? (await ToolApi.getTool(row.id)).data : row
      if (!detail) return
      this.detail = detail
      this.visible = true
    },
    async handleDelete(row) {
      if (!(await this.$modal.confirm('确认删除工具「' + row.name + '」吗？').catch(() => false))) {
        return
      }
      await ToolApi.deleteToolMy(row.id)
      this.$modal.msgSuccess('删除成功')
      this.getList()
    },
    async handlePublic(row) {
      if (
        !(await this.$modal
          .confirm('确认' + (row.publicStatus ? '取消公开' : '公开') + '工具「' + row.name + '」吗？')
          .catch(() => false))
      ) {
        return
      }
      await ToolApi.updateToolPublicStatus(row.id, !row.publicStatus)
      this.$modal.msgSuccess('修改成功')
      this.getList()
    }
  }
}
</script>
