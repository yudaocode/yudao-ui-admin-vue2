<template>
  <el-dialog
    title="模型测试"
    :visible.sync="visible"
    width="520px"
  >
    <el-alert
      v-if="result"
      :title="result"
      :type="success ? 'success' : 'error'"
      show-icon
    />
    <span slot="footer">
      <el-button @click="visible = false">关闭</el-button>
      <el-button
        type="primary"
        :loading="loading"
        @click="test"
      >开始测试</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { ModelProviderApi } from '@/api/ai/model/provider'
export default {
  name: 'AiProviderTestForm',
  data() {
    return { visible: false, loading: false, success: false, result: '', id: null }
  },
  methods: {
    open(id) {
      this.id = id
      this.result = ''
      this.visible = true
    },
    test() {
      this.loading = true
      ModelProviderApi.testModelProvider(this.id)
        .then(({ data }) => {
          this.success = data.connectable
          this.result = data.message
        })
        .catch(() => {
          this.success = false
          this.result = '模型测试失败'
        })
        .finally(() => {
          this.loading = false
        })
    }
  }
}
</script>
