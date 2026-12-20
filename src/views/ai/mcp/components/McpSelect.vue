<template>
  <el-select
    v-model="selectValue"
    v-bind="$attrs"
    filterable
    :placeholder="placeholder"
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
import { McpApi } from '@/api/ai/mcp'
export default {
  name: 'AiMcpSelect',
  inheritAttrs: false,
  props: {
    value: { type: [Number, Array], default: undefined },
    placeholder: { type: String, default: '请选择 MCP' }
  },
  data() {
    return { list: [] }
  },
  computed: {
    selectValue: {
      get() {
        return this.value
      },
      set(value) {
        this.$emit('input', value)
      }
    }
  },
  created() {
    McpApi.getMcpSimpleList().then((res) => {
      this.list = Array.isArray(res.data) ? res.data : []
    })
  }
}
</script>
