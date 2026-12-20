<template>
  <el-select
    v-model="selectValue"
    v-bind="$attrs"
    :placeholder="placeholder"
    filterable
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
import { ModelProviderApi } from '@/api/ai/model/provider'
export default {
  name: 'AiModelProviderSelect',
  inheritAttrs: false,
  props: {
    value: { type: [Number, String], default: undefined },
    placeholder: { type: String, default: '请选择模型供应商' }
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
        this.$emit('change', value)
      }
    }
  },
  mounted() {
    this.loadList()
  },
  methods: {
    loadList() {
      return ModelProviderApi.getModelProviderSimpleList().then((res) => {
        this.list = Array.isArray(res.data) ? res.data : []
      })
    }
  }
}
</script>
