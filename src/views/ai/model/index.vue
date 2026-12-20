<template>
  <div class="app-container">
    <doc-alert
      title="AI 手册"
      url="https://doc.iocoder.cn/ai/build/"
    />
    <el-button @click="providerVisible = true">模型供应商</el-button>
    <el-dialog
      title="模型供应商"
      :visible.sync="providerVisible"
      width="850px"
    >
      <el-button
        v-hasPermi="['ai:model-provider:create']"
        type="primary"
        @click="$refs.provider.open()"
      >
        新增供应商
      </el-button>
      <el-table :data="providers">
        <el-table-column
          prop="name"
          label="名称"
        />
        <el-table-column
          prop="platform"
          label="平台"
        />
        <el-table-column
          label="操作"
          width="290"
        >
          <template slot-scope="{ row }">
            <el-button
              v-hasPermi="['ai:model-provider:update']"
              type="text"
              @click="editProvider(row.id)"
            >
              编辑
            </el-button>
            <el-button
              v-hasPermi="['ai:model-provider:update']"
              type="text"
              @click="$refs.test.open(row.id)"
            >
              连通测试
            </el-button>
            <el-button
              v-if="canImport()"
              type="text"
              @click="$refs.importer.open(row.id)"
            >
              导入模型
            </el-button>
            <el-button
              v-hasPermi="['ai:model-provider:delete']"
              type="text"
              @click="removeProvider(row.id)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
    <provider-form
      ref="provider"
      @success="loadProviders"
    />
    <model-import-form
      ref="importer"
      @success="getList"
    />
    <provider-test-form ref="test" />
    <el-form
      ref="queryForm"
      :model="queryParams"
      :inline="true"
      size="small"
      @submit.native.prevent
    >
      <el-form-item
        label="模型名字"
        prop="name"
      >
        <el-input
          v-model="queryParams.name"
          clearable
          placeholder="请输入模型名字"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="模型标识"
        prop="model"
      >
        <el-input
          v-model="queryParams.model"
          clearable
          placeholder="请输入模型标识"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item
        label="模型平台"
        prop="platform"
      >
        <el-input
          v-model="queryParams.platform"
          clearable
          placeholder="请输入模型平台"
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
        <el-button
          v-hasPermi="['ai:model:create']"
          type="primary"
          plain
          icon="el-icon-plus"
          @click="openForm('create')"
        >
          新增
        </el-button>
      </el-form-item>
    </el-form>

    <el-table
      v-loading="loading"
      :data="list"
      stripe
      :show-overflow-tooltip="true"
    >
      <el-table-column
        label="所属平台"
        prop="platform"
        align="center"
        min-width="100"
      >
        <template slot-scope="scope">
          <dict-tag
            :type="DICT_TYPE.AI_PLATFORM"
            :value="scope.row.platform"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="模型类型"
        prop="type"
        align="center"
        min-width="100"
      >
        <template slot-scope="scope">
          <dict-tag
            :type="DICT_TYPE.AI_MODEL_TYPE"
            :value="scope.row.type"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="模型名字"
        prop="name"
        align="center"
        min-width="180"
      />
      <el-table-column
        label="模型标识"
        prop="model"
        align="center"
        min-width="180"
      />
      <el-table-column
        label="供应商"
        prop="providerId"
        align="center"
        min-width="140"
      >
        <template slot-scope="scope">{{ findProvider(scope.row.providerId) }}</template>
      </el-table-column>
      <el-table-column
        label="排序"
        prop="sort"
        align="center"
        min-width="80"
      />
      <el-table-column
        label="状态"
        prop="status"
        align="center"
        min-width="80"
      >
        <template slot-scope="scope">
          <dict-tag
            :type="DICT_TYPE.COMMON_STATUS"
            :value="scope.row.status"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="温度参数"
        prop="temperature"
        align="center"
        min-width="80"
      />
      <el-table-column
        label="输出 Token 上限"
        prop="maxOutputTokens"
        align="center"
        min-width="140"
      />
      <el-table-column
        label="上下文窗口 Token 数"
        prop="contextTokens"
        align="center"
        min-width="100"
      />
      <el-table-column
        label="操作"
        align="center"
        width="180"
        fixed="right"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['ai:model:update']"
            type="text"
            size="mini"
            @click="testModel(scope.row)"
          >
            验证
          </el-button>
          <el-button
            v-hasPermi="['ai:model:update']"
            type="text"
            @click="openForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['ai:model:delete']"
            type="text"
            size="mini"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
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
    <model-form
      ref="form"
      @success="getList"
    />
  </div>
</template>

<script>
import { ModelApi } from '@/api/ai/model'
import { ModelProviderApi } from '@/api/ai/model/provider'
import { DICT_TYPE } from '@/utils/dict'
import ModelForm from './ModelForm.vue'
import ProviderForm from './ProviderForm.vue'
import ProviderTestForm from './ProviderTestForm.vue'
import ModelImportForm from './ModelImportForm.vue'
import { checkPermi } from '@/utils/permission'

export default {
  name: 'AiModel',
  components: { ModelForm, ProviderForm, ProviderTestForm, ModelImportForm },
  data() {
    return {
      DICT_TYPE,
      loading: true,
      list: [],
      total: 0,
      providers: [],
      providerVisible: false,
      queryParams: {
        pageNo: 1,
        pageSize: 10,
        name: undefined,
        model: undefined,
        platform: undefined
      }
    }
  },
  async created() {
    await this.getList()
    await this.loadProviders()
  },
  methods: {
    getList() {
      this.loading = true
      return ModelApi.getModelPage(this.queryParams)
        .then((response) => {
          this.list = response.data.list
          this.total = response.data.total
        })
        .finally(() => {
          this.loading = false
        })
    },
    canImport() {
      return checkPermi(['ai:model:create']) && checkPermi(['ai:model-provider:update'])
    },
    async editProvider(id) {
      const { data } = await ModelProviderApi.getModelProvider(id)
      this.$refs.provider.open('update', data)
    },
    async removeProvider(id) {
      if (
        !(await this.$confirm('确认删除该供应商？')
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      await ModelProviderApi.deleteModelProvider(id)
      this.$message.success('删除成功')
      this.loadProviders()
    },
    loadProviders() {
      return ModelProviderApi.getModelProviderSimpleList().then((response) => {
        this.providers = response.data
      })
    },
    findProvider(id) {
      const item = this.providers.find((row) => row.id === id)
      return item && item.name
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.handleQuery()
    },
    async testModel(row) {
      const { data } = await ModelApi.testModel(row.id)
      if (data.success) this.$message.success(data.message || '验证成功')
      else this.$message.error(data.message || '验证失败')
    },
    openForm(type, id) {
      this.$refs.form.open(type, id)
    },
    handleDelete(id) {
      this.$modal
        .confirm('是否删除所选中数据？')
        .then(() => ModelApi.deleteModel(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
