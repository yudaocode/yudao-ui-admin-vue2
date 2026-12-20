<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      :model="queryParams"
      :inline="true"
      size="small"
      @submit.native.prevent
    >
      <el-form-item
        label="关键字"
        prop="name"
      >
        <el-input
          v-model="queryParams.name"
          clearable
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
          v-hasPermi="['ai:skill:create']"
          type="primary"
          plain
          icon="el-icon-plus"
          @click="openForm()"
        >
          新增
        </el-button>
        <el-button
          v-hasPermi="['ai:skill:create']"
          @click="
            git = { url: '', overwrite: false }
            gitVisible = true
          "
        >
          从 Git 导入
        </el-button>
        <el-upload
          v-hasPermi="['ai:skill:create']"
          style="display: inline-block"
          action=""
          :auto-upload="false"
          accept=".zip"
          :show-file-list="false"
          :on-change="preview"
        >
          <el-button :loading="importing">导入 ZIP</el-button>
        </el-upload>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
      stripe
      :show-overflow-tooltip="true"
    >
      <el-table-column
        label="编号"
        prop="id"
        width="90"
      />
      <el-table-column
        label="名称"
        prop="name"
        min-width="180"
      />
      <el-table-column
        label="状态"
        prop="status"
        width="100"
      >
        <template slot-scope="{ row }">
          <dict-tag
            :type="DICT_TYPE.COMMON_STATUS"
            :value="row.status"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        prop="createTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="190"
        fixed="right"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            size="mini"
            @click="$router.push({ name: 'AiSkillFile', params: { skillId: scope.row.id } })"
          >
            文件
          </el-button>
          <el-button
            v-hasPermi="['ai:skill:update']"
            type="text"
            size="mini"
            @click="openForm(scope.row)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['ai:skill:delete']"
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
    <el-dialog
      :title="form.id ? '编辑' : '新增'"
      :visible.sync="formVisible"
      width="520px"
      append-to-body
    >
      <el-form
        ref="resourceForm"
        :model="form"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item
          label="名称"
          prop="name"
        >
          <el-input
            v-model="form.name"
            :disabled="!!form.id"
            maxlength="100"
          />
        </el-form-item>
        <el-form-item
          label="描述"
          prop="description"
        >
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            maxlength="500"
          />
        </el-form-item>
        <el-form-item
          label="版本"
          prop="version"
          required
        ><el-input v-model="form.version" /></el-form-item>
        <el-form-item label="启用">
          <el-switch
            v-model="form.status"
            :active-value="0"
            :inactive-value="1"
          />
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button @click="formVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="formLoading"
          @click="submitForm"
        >确定</el-button>
      </span>
    </el-dialog>
    <el-dialog
      title="从 Git 导入"
      :visible.sync="gitVisible"
      append-to-body
      @closed="git = {}"
    >
      <el-form label-width="90px">
        <el-form-item label="仓库地址"><el-input v-model.trim="git.url" /></el-form-item>
        <el-form-item label="分支"><el-input v-model.trim="git.branch" /></el-form-item>
        <el-form-item label="目录"><el-input v-model.trim="git.directory" /></el-form-item>
        <el-form-item label="访问令牌">
          <el-input
            v-model="git.token"
            type="password"
            autocomplete="new-password"
          />
        </el-form-item>
        <el-form-item><el-checkbox v-model="git.overwrite">覆盖同名技能</el-checkbox></el-form-item>
      </el-form>
      <el-button
        slot="footer"
        type="primary"
        :loading="importing"
        @click="importGit"
      >导入</el-button>
    </el-dialog>
    <el-dialog
      title="导入预览"
      :visible.sync="zipVisible"
      append-to-body
    >
      <h3>{{ zip.name }} · {{ zip.version }}</h3>
      <p>{{ zip.fileCount }} 个文件，{{ zip.directoryCount }} 个目录</p>
      <el-input
        type="textarea"
        :rows="12"
        :value="zip.content"
        readonly
      />
      <el-button
        slot="footer"
        type="primary"
        :loading="importing"
        @click="importZip"
      >
        {{ zip.exists ? '覆盖同名技能' : '确认导入' }}
      </el-button>
    </el-dialog>
  </div>
</template>
<script>
import { SkillApi } from '@/api/ai/skill'
export default {
  name: 'AiSkill',
  data() {
    return {
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10, name: undefined },
      gitVisible: false,
      git: {},
      zipVisible: false,
      zip: {},
      importing: false,
      formVisible: false,
      formLoading: false,
      form: { id: undefined, name: '', description: '', version: '1.0.0', status: 0 },
      formRules: {
        name: [
          {
            required: true,
            max: 100,
            pattern: /^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/,
            message: '名称限 100 字以内的字母、数字，单词间可用中划线连接',
            trigger: 'blur'
          }
        ],
        description: [{ required: true, whitespace: true, message: '技能简介不能为空', trigger: 'blur' }],
        version: [{ required: true, message: '版本不能为空', trigger: 'blur' }]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    async preview(file) {
      if (this.importing) return
      this.importing = true
      try {
        this.zip = (await SkillApi.uploadSkillZip(file.raw, true)).data
        this.zipFile = file.raw
        this.zipVisible = true
      } finally {
        this.importing = false
      }
    },
    async importZip() {
      if (this.importing) return
      this.importing = true
      try {
        await SkillApi.uploadSkillZip(this.zipFile, false, this.zip.exists)
        this.zipVisible = false
        this.handleQuery()
      } finally {
        this.importing = false
      }
    },
    async importGit() {
      if (this.importing || !this.git.url) return
      if (this.git.token && !this.git.url.startsWith('https://')) {
        return this.$message.warning('使用令牌时请填写 HTTPS 仓库地址')
      }
      this.importing = true
      try {
        const { data } = await SkillApi.importSkillGitMy({ ...this.git })
        this.gitVisible = false
        this.handleQuery()
        this.$message.success('已导入 ' + data.fileCount + ' 个文件，跳过 ' + data.skippedCount + ' 个')
      } finally {
        this.importing = false
      }
    },
    openForm(row) {
      this.form = row
        ? {
          id: row.id,
          name: row.name || '',
          description: row.description || '',
          version: row.version,
          status: row.status
        }
        : { id: undefined, name: '', description: '', version: '1.0.0', status: 0 }
      this.formVisible = true
      this.$nextTick(() => this.$refs.resourceForm && this.$refs.resourceForm.clearValidate())
    },
    submitForm() {
      this.$refs.resourceForm.validate((valid) => {
        if (!valid) return
        this.formLoading = true
        const action = this.form.id ? SkillApi.updateSkillMy : SkillApi.createSkillMy
        action(this.form)
          .then(() => {
            this.$modal.msgSuccess('保存成功')
            this.formVisible = false
            this.getList()
          })
          .finally(() => {
            this.formLoading = false
          })
      })
    },
    getList() {
      this.loading = true
      return SkillApi.getSkillMyPage(this.queryParams)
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
      this.$refs.queryForm.resetFields()
      this.handleQuery()
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该数据吗？')
        .then(() => SkillApi.deleteSkillMy(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
