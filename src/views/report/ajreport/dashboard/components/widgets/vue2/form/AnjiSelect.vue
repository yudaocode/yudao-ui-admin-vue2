<template>
  <el-select
    v-model="localValue"
    filterable
    clearable
    :placeholder="placeholder"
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
  name: 'AjAnjiSelect',
  props: { options: { type: Object, default: () => ({}) }, value: { type: [String, Number], default: '' }},
  data() {
    return { localValue: this.value }
  },
  computed: {
    items() {
      return this.options.options || []
    },
    placeholder() {
      return this.options.placeholder || '请选择'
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
      this.$emit('change', { value, label: this.items.find((item) => item.value === value)?.label || '' })
    }
  }
}
</script>
