<template>
  <el-select
    v-model="localValue"
    :placeholder="placeholder"
    :clearable="options.clearable !== false"
    :multiple="Boolean(options.multiple)"
    :style="styleObj"
    @change="emitChange"
  >
    <el-option
      v-for="item in items"
      :key="String(item.value)"
      :label="item.label"
      :value="item.value"
    />
  </el-select>
</template>
<script>
export default {
  name: 'AjWidgetSelect',
  props: {
    options: { type: Object, default: () => ({}) },
    value: { type: [String, Number, Array], default: '' }
  },
  data() {
    return { localValue: this.value }
  },
  computed: {
    items() {
      return this.options.options || this.options.data || []
    },
    placeholder() {
      return this.options.placeholder || '请选择'
    },
    styleObj() {
      return { width: this.options.width ? `${this.options.width}px` : '100%' }
    }
  },
  watch: {
    value(value) {
      this.localValue = value
    }
  },
  methods: {
    emitChange(value) {
      const item = this.items.find((option) => option.value === value)
      this.$emit('input', value)
      this.$emit('change', { value, label: item ? item.label : value })
    }
  }
}
</script>
