<template>
  <el-input
    v-model="localValue"
    :placeholder="placeholder"
    :style="styleObj"
    @change="emitChange"
  />
</template>
<script>
export default {
  name: 'AjWidgetInput',
  props: { options: { type: Object, default: () => ({}) }, value: { type: [String, Number], default: '' }},
  data() {
    return { localValue: this.value }
  },
  computed: {
    placeholder() {
      return this.options.placeholder || '请输入内容'
    },
    styleObj() {
      return {
        width: this.options.width ? `${this.options.width}px` : '100%',
        height: this.options.height ? `${this.options.height}px` : undefined
      }
    }
  },
  watch: {
    value(value) {
      this.localValue = value
    }
  },
  methods: {
    emitChange(value) {
      this.$emit('input', value)
      this.$emit('change', { value, label: value })
    }
  }
}
</script>
