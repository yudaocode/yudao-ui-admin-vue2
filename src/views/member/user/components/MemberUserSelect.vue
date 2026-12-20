<template>
  <div>
    <el-input
      :value="displayLabel"
      :placeholder="placeholder"
      :disabled="disabled"
      readonly
      @click.native="open"
      @mouseenter.native="hovering = true"
      @mouseleave.native="hovering = false"
    >
      <i
        v-if="clearable && !disabled && hovering && ids.length"
        slot="suffix"
        class="el-input__icon el-icon-circle-close"
        @click.stop="reset"
      />
      <i
        v-else
        slot="suffix"
        class="el-input__icon el-icon-search"
      />
    </el-input>
    <member-user-select-dialog
      ref="dialog"
      :multiple="multiple"
      @selected="handleSelected"
    />
  </div>
</template>
<script>
import { getUserSelectList } from '@/api/member/user'
import MemberUserSelectDialog from './MemberUserSelectDialog.vue'

export default {
  name: 'MemberUserSelect',
  components: { MemberUserSelectDialog },
  props: {
    value: { type: [String, Number, Array], default: undefined },
    multiple: Boolean,
    disabled: Boolean,
    clearable: { type: Boolean, default: true },
    placeholder: { type: String, default: '请选择会员' }
  },
  data() {
    return { items: [], hovering: false }
  },
  computed: {
    ids() {
      return this.value == null || this.value === '' ? [] : [].concat(this.value)
    },
    displayLabel() {
      return this.ids
        .map((id) => this.items.find((item) => String(item.id) === String(id))?.nickname || '会员 ' + id)
        .join('、')
    }
  },
  watch: {
    ids: { immediate: true, handler: 'resolveItems' }
  },
  methods: {
    async resolveItems(ids) {
      const cached = ids
        .map((id) => this.items.find((item) => String(item.id) === String(id)))
        .filter(item => item?.nickname != null)
      this.items = cached
      if (cached.length === ids.length) return
      try {
        const { data: rows } = await getUserSelectList(ids)
        if (this.ids === ids) this.items = rows || []
      } catch (error) {
        console.warn('会员信息回填失败', error)
      }
    },
    reset() {
      this.items = []
      this.$emit('input', this.multiple ? [] : undefined)
    },
    open() {
      if (this.disabled) return
      this.$refs.dialog.open(
        this.ids.map((id) => this.items.find((item) => String(item.id) === String(id)) || { id })
      )
    },
    handleSelected(rows) {
      this.items = rows.map(row => this.items.find(item => String(item.id) === String(row.id)) || row)
      this.$emit('input', this.multiple ? rows.map((row) => row.id) : rows[0].id)
    }
  }
}
</script>
