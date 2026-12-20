<template>
  <el-select
    :value="value"
    v-bind="$attrs"
    multiple
    filterable
    clearable
    @input="$emit('input', $event)"
  >
    <el-option
      v-for="item in list"
      :key="item.id"
      :label="item.name"
      :value="item.id"
    />
  </el-select>
</template>
<script>
import { KnowledgeApi } from '@/api/ai/knowledge'
export default {
  name: 'AiKnowledgeSelect',
  props: { value: { type: Array, default: () => [] }},
  data() {
    return { list: [] }
  },
  async created() {
    this.list = (await KnowledgeApi.getKnowledgeSimpleList()).data || []
  }
}
</script>
