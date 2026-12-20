<template>
  <el-dialog
    title="导入模型"
    :visible.sync="visible"
    width="760px"
  >
    <el-table
      :data="models"
      @selection-change="selected = $event"
    >
      <el-table-column
        type="selection"
        width="50"
      />
      <el-table-column
        prop="model"
        label="模型标识"
      />
      <el-table-column
        prop="contextTokens"
        label="上下文窗口"
      >
        <template slot-scope="scope"><el-input-number
          v-model="scope.row.contextTokens"
          :min="1"
        /></template>
      </el-table-column>
      <el-table-column
        prop="maxOutputTokens"
        label="输出 Token 上限"
      >
        <template slot-scope="scope">
          <el-input-number
            v-model="scope.row.maxOutputTokens"
            :min="1"
          />
        </template>
      </el-table-column>
    </el-table>
    <span slot="footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        :loading="loading"
        @click="submit"
      >导入</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { ModelProviderApi } from '@/api/ai/model/provider'
export default {
  name: 'AiModelImportForm',
  data() {
    return { visible: false, providerId: null, loading: false, models: [], selected: [] }
  },
  methods: {
    async open(id) {
      const [{ data: models }, { data: imported }] = await Promise.all([
        ModelProviderApi.getRemoteModelList(id),
        ModelProviderApi.getImportedModelList(id)
      ])
      this.providerId = id
      this.models = models
        .filter((item) => !imported.includes(item.model))
        .map((item) => ({ contextTokens: undefined, maxOutputTokens: undefined, ...item }))
      this.selected = []
      this.visible = true
    },
    async submit() {
      if (
        !this.selected.length ||
        this.selected.some((item) => !item.contextTokens || !item.maxOutputTokens)
      ) {
        return this.$message.warning('请勾选模型并填写上下文和输出上限')
      }
      this.loading = true
      try {
        const { data } = await ModelProviderApi.importModelList({
          providerId: this.providerId,
          models: this.selected
        })
        this.$message.success('已导入 ' + data + ' 个模型')
        this.$emit('success')
        this.visible = false
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
