<template>
  <el-select
    v-bind="$attrs"
    :value="value"
    :placeholder="placeholder"
    filterable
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
import { AgentApi } from '@/api/ai/agent'
export default {
  name: 'AiAgentSelect',
  inheritAttrs: false,
  props: {
    value: { type: [Number, String, Array], default: undefined },
    placeholder: { type: String, default: '请选择 Agent' },
    status: { type: Number, default: undefined },
    admin: { type: Boolean, default: true }
  },
  data() {
    return { list: [] }
  },
  mounted() {
    this.load()
  },
  methods: {
    load() {
      const promise = this.admin
        ? AgentApi.getAgentAdminSimpleList(this.status)
        : AgentApi.getAgentSimpleList()
      return promise.then((res) => {
        this.list = Array.isArray(res.data) ? res.data : []
      })
    }
  }
}
</script>
