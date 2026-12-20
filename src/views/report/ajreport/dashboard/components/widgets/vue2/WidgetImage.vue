<template><img
  class="aj-widget-image"
  :src="src"
  :alt="alt"
  :style="imageStyle"
></template>
<script>
export default {
  name: 'AjWidgetImage',
  props: {
    value: { type: Object, default: () => ({}) },
    options: { type: Object, default: () => ({}) }
  },
  computed: {
    src() {
      return (
        (this.value.setup || {}).imageAdress ||
        this.options.url ||
        this.options.src ||
        this.value.url ||
        this.value.src ||
        ''
      )
    },
    alt() {
      return this.options.alt || this.value.alt || ''
    },
    imageStyle() {
      return Object.assign({ width: '100%', height: '100%', objectFit: 'contain' }, this.options.style || {})
    }
  }
}
</script>
