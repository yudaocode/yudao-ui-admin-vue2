<template>
  <div
    class="aj-widget-text"
    :style="textStyle"
  >{{ text }}</div>
</template>
<script>
export default {
  name: 'AjWidgetText',
  props: {
    value: { type: Object, default: () => ({}) },
    options: { type: Object, default: () => ({}) }
  },
  computed: {
    text() {
      const setup = this.value.setup || {}
      const data = this.options.staticData
      const text =
        data == null || data === '' || data === '文本框' ? setup.text || this.options.text || '' : data
      return (typeof text === 'object' ? JSON.stringify(text) : String(text)) + (setup.joinText || '')
    },
    textStyle() {
      const setup = this.value.setup || {}
      return {
        color: setup.color || setup.fontColor,
        fontSize: setup.fontSize && setup.fontSize + 'px',
        textAlign: setup.textAlign,
        fontWeight: setup.fontWeight
      }
    }
  }
}
</script>
<style scoped>
.aj-widget-text {
  width: 100%;
  height: 100%;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
