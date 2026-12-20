<template>
  <div>
    <div class="row">
      <el-form-item
        v-if="capability.sizes.length"
        label="尺寸"
      >
        <el-select v-model="localOptions.size">
          <el-option
            v-for="item in capability.sizes"
            :key="item"
            :label="item"
            :value="item"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        v-if="capability.resolutions.length"
        label="分辨率"
      >
        <el-select
          v-model="localResolution"
          allow-create
          filterable
        >
          <el-option
            v-for="item in capability.resolutions"
            :key="item"
            :label="item"
            :value="item"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        v-if="capability.durations.length"
        label="时长（秒）"
      >
        <el-select v-model="localDuration">
          <el-option
            v-for="item in capability.durations"
            :key="item"
            :label="item"
            :value="item"
          />
        </el-select>
      </el-form-item>
    </div>
    <el-form-item
      v-if="capability.fields.includes('negativePrompt')"
      label="反向提示词"
    >
      <el-input
        v-model="localOptions.negativePrompt"
        maxlength="500"
      />
    </el-form-item>
    <el-form-item
      v-if="capability.fields.includes('generateAudio')"
      label="生成音频"
    >
      <el-switch v-model="localOptions.generateAudio" />
    </el-form-item>
  </div>
</template>
<script>
export default {
  name: 'AiVideoParamsForm',
  props: {
    capability: { type: Object, default: () => ({ sizes: [], resolutions: [], durations: [], fields: [] }) },
    options: { type: Object, default: () => ({}) },
    resolution: { type: String, default: '' },
    duration: { type: [Number, String], default: undefined }
  },
  computed: {
    localOptions: {
      get() {
        return this.options
      },
      set(value) {
        this.$emit('update:options', value)
      }
    },
    localResolution: {
      get() {
        return this.resolution
      },
      set(value) {
        this.$emit('update:resolution', value)
      }
    },
    localDuration: {
      get() {
        return this.duration
      },
      set(value) {
        this.$emit('update:duration', value)
      }
    }
  }
}
</script>
<style scoped>
.row {
  display: flex;
  gap: 8px;
}
.row .el-form-item {
  flex: 1;
}
</style>
