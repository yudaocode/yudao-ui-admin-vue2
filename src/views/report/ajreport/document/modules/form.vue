<template>
  <el-dialog
    :title="(form.id ? '编辑' : '新增') + '数据报表'"
    :visible.sync="visible"
    width="580px"
    append-to-body
  >
    <el-form
      ref="editor"
      :model="form"
      label-width="105px"
    >
      <el-form-item
        label="名称"
        prop="name"
        required
      >
        <el-input
          v-model.trim="form.name"
          maxlength="50"
        />
      </el-form-item>
      <el-form-item
        label="编码"
        prop="code"
        required
      >
        <el-input
          v-model.trim="form.code"
          :disabled="!!form.id"
          maxlength="50"
        />
      </el-form-item>
      <el-form-item label="报表类型">
        <el-radio-group
          v-model="form.type"
          :disabled="!!form.id"
        >
          <el-radio label="excel">Excel</el-radio>
          <el-radio label="word">Word</el-radio>
          <el-radio label="pdf">PDF</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="分组"><el-input v-model="form.groupName" /></el-form-item>
      <el-form-item label="作者"><el-input v-model="form.author" /></el-form-item>
      <el-form-item label="缩略图">
        <el-input
          v-model="form.picUrl"
          placeholder="请输入图片地址"
        />
      </el-form-item>
      <el-form-item label="描述"><el-input
        v-model="form.description"
        type="textarea"
      /></el-form-item>
      <el-form-item label="启用">
        <el-switch
          v-model="form.status"
          :active-value="0"
          :inactive-value="1"
        />
      </el-form-item>
      <el-form-item label="可见范围">
        <el-radio-group
          v-model="form.viewScope"
          @change="loadOptions"
        >
          <el-radio :label="0">全部</el-radio>
          <el-radio :label="1">指定用户或角色</el-radio>
        </el-radio-group>
      </el-form-item>
      <template v-if="form.viewScope === 1">
        <el-form-item label="用户">
          <el-select
            v-model="form.viewUserIds"
            multiple
            filterable
          >
            <el-option
              v-for="u in users"
              :key="u.id"
              :value="u.id"
              :label="u.nickname"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="角色">
          <el-select
            v-model="form.viewRoleIds"
            multiple
            filterable
          >
            <el-option
              v-for="r in roles"
              :key="r.id"
              :value="r.id"
              :label="r.name"
            />
          </el-select>
        </el-form-item>
      </template>
    </el-form>
    <div slot="footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        :loading="loading"
        @click="submit"
      >保存</el-button>
    </div>
  </el-dialog>
</template>
<script>
import { getSimpleUserList } from '@/api/system/user'
import { getSimpleRoleList } from '@/api/system/role'
import { getDocument, createDocument, updateDocument } from '@/api/report/ajreport/document'
export default {
  name: 'ReportDocumentForm',
  data() {
    return { visible: false, loading: false, form: {}, users: [], roles: [] }
  },
  methods: {
    async open(type, id) {
      const form = {
        id,
        version: undefined,
        name: '',
        code: '',
        type: 'excel',
        groupName: '',
        author: '',
        picUrl: '',
        description: '',
        status: 0,
        viewScope: 0,
        viewUserIds: [],
        viewRoleIds: []
      }
      if (id) {
        const detail = await getDocument(id).catch(() => null)
        if (!detail) return
        const { data } = detail
        if (!data || data.version == null) return this.$message.error('未获取到报表版本，请刷新后重试')
        Object.keys(form).forEach((key) => {
          if (data[key] != null) form[key] = data[key]
        })
      }
      this.form = form
      this.visible = true
      this.$nextTick(() => this.$refs.editor.clearValidate())
      this.loadOptions()
    },
    async loadOptions() {
      if (this.form.viewScope !== 1) return
      const options = await Promise.all([getSimpleUserList(), getSimpleRoleList()]).catch(() => null)
      if (!options) return
      const [users, roles] = options
      this.users = users.data
      this.roles = roles.data
    },
    async submit() {
      if (!(await this.$refs.editor.validate().catch(() => false))) return
      const data = { ...this.form }
      if (data.viewScope === 0) {
        data.viewUserIds = []
        data.viewRoleIds = []
      } else if (!data.viewUserIds.length && !data.viewRoleIds.length) {
        return this.$message.warning('请选择可见用户或角色')
      }
      this.loading = true
      try {
        await (data.id ? updateDocument : createDocument)(data)
        this.visible = false
        this.$message.success('保存成功')
        this.$emit('success')
      } catch (error) {
        if (error.message) this.$message.error(error.message)
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
