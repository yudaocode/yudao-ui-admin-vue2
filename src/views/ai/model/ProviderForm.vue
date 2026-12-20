<template>
  <el-dialog
    :title="title"
    :visible.sync="visible"
    width="620px"
  >
    <el-form
      ref="form"
      :model="formData"
      :rules="rules"
      label-width="110px"
    >
      <el-form-item
        label="模型供应商"
        prop="name"
      >
        <el-input
          v-model="formData.name"
          maxlength="50"
        />
      </el-form-item>
      <el-form-item
        label="所属平台"
        prop="platform"
      >
        <el-select
          v-model="formData.platform"
          filterable
        >
          <el-option
            v-for="dict in getDictDatas(DICT_TYPE.AI_PLATFORM)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="头像地址"><el-input v-model="formData.avatar" /></el-form-item>
      <el-form-item label="请求头">
        <el-input
          v-model="headers"
          type="textarea"
          placeholder="JSON 对象"
        />
      </el-form-item>
      <el-form-item label="接口地址"><el-input v-model="formData.url" /></el-form-item>
      <el-form-item
        label="API 密钥"
        prop="apiKey"
      >
        <el-input
          v-model="formData.apiKey"
          type="password"
          show-password
        />
      </el-form-item>
      <el-form-item label="状态">
        <el-switch
          v-model="formData.status"
          :active-value="0"
          :inactive-value="1"
        />
      </el-form-item>
      <el-form-item label="备注"><el-input
        v-model="formData.remark"
        type="textarea"
      /></el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        @click="submit"
      >确定</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { ModelProviderApi } from '@/api/ai/model/provider'
export default {
  name: 'AiProviderForm',
  data() {
    return {
      visible: false,
      title: '',
      formType: 'create',
      headers: '',
      formData: {},
      rules: {
        platform: [{ required: true, message: '请输入平台标识' }],
        apiKey: [{ required: true, message: '请输入 API 密钥' }],
        name: [{ required: true, message: '模型供应商不能为空', trigger: 'blur' }]
      }
    }
  },
  methods: {
    open(type = 'create', data) {
      this.formType = type
      this.title = type === 'create' ? '新增供应商' : '编辑供应商'
      this.formData = Object.assign(
        { avatar: '', status: 0, name: '', platform: '', url: '', apiKey: '', remark: '' },
        data
      )
      this.headers = JSON.stringify(this.formData.headers || {}, null, 2)
      this.visible = true
    },
    submit() {
      this.$refs.form.validate((valid) => {
        if (!valid) return
        try {
          const headers = JSON.parse(this.headers || '{}')
          if (
            !headers ||
            typeof headers !== 'object' ||
            Array.isArray(headers) ||
            Object.values(headers).some((value) => typeof value !== 'string')
          ) { throw new Error() }
          this.formData.headers = headers
        } catch {
          return this.$message.warning('请求头应为字符串键值对组成的 JSON 对象')
        }
        const call =
          this.formType === 'create'
            ? ModelProviderApi.createModelProvider(this.formData)
            : ModelProviderApi.updateModelProvider(this.formData)
        call.then(() => {
          this.$message.success('保存成功')
          this.visible = false
          this.$emit('success')
        })
      })
    }
  }
}
</script>
