<template>
  <el-alert
    class="aj-widget-unsupported"
    type="warning"
    :closable="false"
    :title="`暂未支持大屏组件：${type || 'unknown'}`"
  />
</template>
<script>
export default {
  name: 'AjWidgetUnsupported',
  props: {
    type: { type: String, default: '' }
  }
}
</script>
