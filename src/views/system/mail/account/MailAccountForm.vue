<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="dialogVisible"
    :show-close="!formLoading"
    :close-on-click-modal="false"
    :close-on-press-escape="!formLoading"
    width="560px"
    append-to-body
  >
    <el-form
      ref="form"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="150px"
    >
      <el-form-item
        label="邮箱"
        prop="mail"
      ><el-input
        v-model="formData.mail"
        placeholder="请输入邮箱"
      /></el-form-item>
      <el-form-item
        label="用户名"
        prop="username"
      ><el-input
        v-model="formData.username"
        placeholder="请输入用户名"
      /></el-form-item>
      <el-form-item
        label="密码"
        prop="password"
      ><el-input
        v-model="formData.password"
        type="password"
        show-password
        placeholder="请输入密码"
      /></el-form-item>
      <el-form-item
        label="SMTP 服务器域名"
        prop="host"
      ><el-input
        v-model="formData.host"
        placeholder="请输入 SMTP 服务器域名"
      /></el-form-item>
      <el-form-item
        label="SMTP 服务器端口"
        prop="port"
      ><el-input-number
        v-model="formData.port"
        :min="1"
        :max="65535"
        controls-position="right"
      /></el-form-item>
      <el-form-item label="是否开启 SSL"><el-switch v-model="formData.sslEnable" /></el-form-item>
      <el-form-item label="是否开启 STARTTLS"><el-switch v-model="formData.starttlsEnable" /></el-form-item>
      <el-form-item
        label="SMTP 读取超时"
        prop="timeout"
      >
        <el-input-number
          v-model="formData.timeout"
          :min="0"
          :max="65535"
          :precision="0"
        />
        <span style="margin-left: 8px">毫秒，0 表示不限制</span>
      </el-form-item>
    </el-form>
    <div
      slot="footer"
      class="dialog-footer"
    >
      <el-button
        type="primary"
        :loading="formLoading"
        @click="submitForm"
      >确 定</el-button><el-button
        :disabled="formLoading"
        @click="dialogVisible = false"
      >取 消</el-button>
    </div>
  </el-dialog>
</template>
<script>
import {
  getMailAccount,
  createMailAccount,
  updateMailAccount
} from '@/api/system/mail/account'
export default {
  name: 'SystemMailAccountForm',
  data() {
    return {
      dialogVisible: false,
      dialogTitle: '',
      formType: 'create',
      formLoading: false,
      openSequence: 0,
      formData: this.defaultForm(),
      formRules: {
        mail: [
          { required: true, message: '邮箱不能为空', trigger: 'blur' },
          {
            type: 'email',
            message: '请输入正确的邮箱格式',
            trigger: ['blur', 'change']
          }
        ],
        username: [
          { required: true, message: '用户名不能为空', trigger: 'blur' }
        ],
        password: [
          { required: true, message: '密码不能为空', trigger: 'blur' }
        ],
        host: [
          {
            required: true,
            message: 'SMTP 服务器域名不能为空',
            trigger: 'blur'
          }
        ],
        timeout: [
          { required: true, message: 'SMTP 读取超时不能为空', trigger: 'change' }
        ],
        port: [
          {
            required: true,
            message: 'SMTP 服务器端口不能为空',
            trigger: 'change'
          }
        ]
      }
    }
  },
  methods: {
    defaultForm() {
      return {
        id: undefined,
        mail: '',
        username: '',
        password: '',
        host: '',
        port: 465,
        sslEnable: true,
        starttlsEnable: false,
        timeout: 0
      }
    },
    open(type, id) {
      const sequence = ++this.openSequence
      this.formLoading = false
      this.dialogVisible = true
      this.formType = type || 'create'
      this.dialogTitle =
        this.formType === 'update' ? '修改邮箱账号' : '添加邮箱账号'
      this.formData = this.defaultForm()
      this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate())
      if (id !== undefined && id !== null) {
        this.formLoading = true
        getMailAccount(id)
          .then((response) => {
            if (sequence !== this.openSequence) return
            if (!response.data) {
              this.$modal.msgError('邮箱账号不存在')
              this.dialogVisible = false
              return
            }
            this.formData = { ...response.data, timeout: response.data.timeout ?? 0 }
          })
          .catch(() => {
            if (sequence === this.openSequence) this.dialogVisible = false
          })
          .finally(() => {
            if (sequence === this.openSequence) this.formLoading = false
          })
      }
    },
    submitForm() {
      if (this.formLoading) return
      this.$refs.form.validate((valid) => {
        if (!valid) return
        const sequence = this.openSequence
        this.formLoading = true
        const request =
          this.formType === 'create'
            ? createMailAccount(this.formData)
            : updateMailAccount(this.formData)
        request
          .then(() => {
            if (sequence !== this.openSequence) return
            this.$modal.msgSuccess(
              this.formType === 'create' ? '新增成功' : '修改成功'
            )
            this.dialogVisible = false
            this.$emit('success')
          })
          .catch(() => {})
          .finally(() => {
            if (sequence === this.openSequence) this.formLoading = false
          })
      })
    }
  }
}
</script>
