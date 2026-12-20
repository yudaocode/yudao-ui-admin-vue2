<template>
  <el-dialog
    title="创建分享"
    :visible.sync="visible"
    width="520px"
    @closed="result = null"
  >
    <el-form
      v-if="!result"
      ref="form"
      :model="form"
      label-width="100px"
    >
      <el-form-item label="报表编码">{{ form.reportCode }}</el-form-item>
      <el-form-item
        label="有效期"
        prop="validDays"
        :rules="[{ required: true, message: '请选择有效期' }]"
      >
        <el-select v-model="form.validDays">
          <el-option
            v-for="day in days"
            :key="day.value"
            :value="day.value"
            :label="day.label"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="设置分享码"><el-switch v-model="form.passwordEnabled" /></el-form-item>
      <el-form-item
        v-if="form.passwordEnabled"
        label="分享码"
        prop="password"
        :rules="[{ pattern: /^[0-9a-zA-Z]{4,10}$/, message: '4 ~ 10 位字母或数字' }]"
      >
        <el-input
          v-model.trim="form.password"
          placeholder="留空随机生成"
          maxlength="10"
        />
      </el-form-item>
    </el-form>
    <div v-else>
      <el-input
        readonly
        :value="url"
      />
      <p v-if="result.password">分享码仅显示一次，请保存：{{ result.password }}</p>
    </div>
    <span slot="footer">
      <el-button @click="visible = false">关闭</el-button>
      <el-button
        v-if="!result"
        type="primary"
        :loading="loading"
        @click="submit"
      >创建</el-button>
      <el-button
        v-else
        type="primary"
        @click="copy"
      >复制链接</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { getIntDictOptions } from '@/utils/dict'
import { createShare } from '@/api/report/ajreport/share'
export default {
  name: 'ShareCreateForm',
  data() {
    return { visible: false, loading: false, form: {}, result: null }
  },
  computed: {
    days() {
      return getIntDictOptions('report_aj_share_valid_days')
    },
    url() {
      return window.location.origin + this.$router.resolve(this.result.url).href
    }
  },
  methods: {
    open(reportCode) {
      this.result = null
      this.form = { reportCode, validDays: this.days[0]?.value, passwordEnabled: false, password: '' }
      this.visible = true
    },
    async submit() {
      if (!(await this.$refs.form.validate().catch(() => false))) return
      this.loading = true
      try {
        const { password, ...data } = this.form
        if (data.passwordEnabled && password) data.password = password
        this.result = (await createShare(data)).data
        this.form.password = ''
      } catch (e) {
        if (e.message) this.$message.error(e.message)
      } finally {
        this.loading = false
      }
    },
    async copy() {
      try {
        await navigator.clipboard.writeText(
          this.url + (this.result.password ? ' 分享码：' + this.result.password : '')
        )
        this.$modal.msgSuccess('复制成功')
      } catch {
        this.$modal.msgError('复制失败，请手动复制')
      }
    }
  }
}
</script>
