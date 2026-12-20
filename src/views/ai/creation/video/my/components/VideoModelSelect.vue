<template>
  <div>
    <el-form-item label="服务商">
      <el-select
        v-model="platform"
        placeholder="请选择服务商"
        class="w-full"
      >
        <el-option
          v-for="item in platformList"
          :key="item"
          :label="item"
          :value="item"
        />
      </el-select>
    </el-form-item>
    <el-form-item label="模型">
      <el-select
        v-model="modelId"
        placeholder="请选择视频模型"
        class="w-full"
        @change="$emit('change')"
      >
        <el-option
          v-for="item in modelList"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </el-select>
      <div
        v-if="!models.length"
        class="tip"
      >暂无可用模型，请先配置视频模型</div>
    </el-form-item>
  </div>
</template>
<script>
export default {
  name: 'AiVideoModelSelect',
  props: {
    models: { type: Array, default: () => [] },
    value: { type: [Number, String], default: undefined }
  },
  computed: {
    modelId: {
      get() {
        return this.value
      },
      set(value) {
        this.$emit('input', value)
      }
    },
    platformList() {
      return [...new Set(this.models.map((item) => item.platform))]
    },
    platform: {
      get() {
        const item = this.models.find((item) => item.id === this.modelId)
        return item && item.platform
      },
      set(value) {
        const item = this.models.find((item) => item.platform === value)
        this.modelId = item && item.id
        this.$emit('change')
      }
    },
    modelList() {
      return this.models.filter((item) => item.platform === this.platform)
    }
  }
}
</script>
<style scoped>
.w-full {
  width: 100%;
}
.tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}
</style>
