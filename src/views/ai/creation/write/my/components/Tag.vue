<template>
  <div class="tag-list">
    <span
      v-for="tag in tags"
      :key="tag.value"
      class="tag"
      :class="{ active: value === tag.value }"
      @click="$emit('input', tag.value)"
    >
      {{ tag.label }}
    </span>
  </div>
</template>
<script>
export default {
  name: 'AiWriteTag',
  props: { tags: { type: Array, default: () => [] }, value: { type: [String, Number], default: undefined }}
}
</script>
<style scoped>
.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tag {
  padding: 4px 8px;
  border: 2px solid #dddfe3;
  cursor: pointer;
  border-radius: 4px;
  font-size: 12px;
}
.tag.active {
  border-color: #409eff;
  color: #409eff;
}
</style>
