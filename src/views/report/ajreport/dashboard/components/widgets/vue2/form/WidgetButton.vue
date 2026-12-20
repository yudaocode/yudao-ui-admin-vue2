<template>
  <el-button
    :type="options.type || 'primary'"
    :size="options.size || 'small'"
    :style="styleObj"
    @click="$emit('click')"
  >
    {{ options.text || options.label || '查询' }}
  </el-button>
</template>
<script>
export default {
  name: 'AjWidgetButton',
  props: { options: { type: Object, default: () => ({}) }},
  computed: {
    styleObj() {
      return {
        width: this.options.width ? `${this.options.width}px` : undefined,
        height: this.options.height ? `${this.options.height}px` : undefined
      }
    }
  }
}
</script>
