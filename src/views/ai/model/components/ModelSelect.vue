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
    >
      <span>{{ item.name }}</span>
      <small
        v-if="item.description"
        class="description"
      >{{ item.description }}</small>
    </el-option>
  </el-select>
</template>
<script>
import { ModelApi } from '@/api/ai/model'
export default {
  name: 'AiModelSelect',
  inheritAttrs: false,
  props: {
    value: { type: [Number, String], default: undefined },
    type: { type: [Number, String], default: undefined },
    platform: { type: String, default: undefined },
    providerId: { type: [Number, String], default: undefined },
    placeholder: { type: String, default: '请选择模型' }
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
  watch: { type: 'loadList', platform: 'loadList', providerId: 'loadList' },
  mounted() {
    this.loadList()
  },
  methods: {
    loadList() {
      return ModelApi.getModelSimpleList(this.type, this.platform).then((res) => {
        const list = Array.isArray(res.data) ? res.data : []
        this.list = this.providerId
          ? list.filter((item) => String(item.providerId) === String(this.providerId))
          : list
        this.$emit('loaded', this.list)
      })
    }
  }
}
</script>
<style scoped>
.description {
  display: block;
  color: #909399;
  font-size: 12px;
}
</style>
