<template>
  <el-date-picker
    v-model="localValue"
    :type="picker[0]"
    :value-format="picker[1]"
    range-separator="至"
    start-placeholder="开始时间"
    end-placeholder="结束时间"
    :clearable="options.clearable !== false"
    :style="styleObj"
    @change="emitChange"
  />
</template>
<script>
export default {
  name: 'AjWidgetFormTime',
  props: { options: { type: Object, default: () => ({}) }, value: { type: Array, default: () => [] }},
  data() {
    return { localValue: this.value }
  },
  computed: {
    picker() {
      const config = {
        monthrange: ['monthrange', 'yyyyMM'],
        monthrange2: ['monthrange', 'yyyy-MM'],
        daterange: ['daterange', 'yyyy-MM-dd'],
        daterange2: ['daterange', 'yyyyMMdd']
      }
      return config[this.options.dateType] || ['datetimerange', 'yyyy-MM-dd HH:mm:ss']
    },
    styleObj() {
      return { width: this.options.width ? `${this.options.width}px` : '100%' }
    }
  },
  watch: {
    'options.dateType'() {
      this.localValue = []
      this.$emit('input', [])
    },
    value(value) {
      this.localValue = value
    }
  },
  methods: {
    emitChange(value) {
      this.$emit('input', value)
      if (!value?.length) return
      this.$emit('change', { value, label: value, startTime: value[0], endTime: value[1] })
    }
  }
}
</script>
