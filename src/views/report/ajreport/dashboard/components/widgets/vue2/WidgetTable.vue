<template>
  <div>
    <el-table
      :data="page.rows"
      :title="page.hint"
      border
      size="mini"
      :height="pager ? 'calc(100% - 32px)' : '100%'"
    >
      <el-table-column
        v-for="(column, i) in columns"
        :key="column.prop"
        :prop="column.prop"
        :label="column.label || column.prop"
      >
        <template slot-scope="{ row }">
          <span
            v-if="i === 0 && tree"
            :style="{ paddingLeft: row.depth * indent + 'px' }"
          >
            <el-button
              v-if="row.hasChildren"
              type="text"
              :icon="collapsed(row) ? 'el-icon-caret-right' : 'el-icon-caret-bottom'"
              @click="toggle(row)"
            />
          </span>
          {{ row.row[column.prop] }}
        </template>
      </el-table-column>
    </el-table>
    <el-pagination
      v-if="pager"
      small
      layout="prev,pager,next"
      :current-page="pager.pageNo"
      :page-size="pager.pageSize"
      :total="pager.total"
      @current-change="changePage"
    />
  </div>
</template>
<script>
import {
  getTableTreeConfig,
  buildTreeRows,
  pageTreeByRoots,
  describeTreeIssues,
  visibleTreeRows
} from '../../table-tree'
export default {
  name: 'AjWidgetTable',
  props: {
    value: { type: Object, default: () => ({}) },
    options: { type: Object, default: () => ({}) }
  },
  data() {
    return { pageNo: 1, toggled: [] }
  },
  computed: {
    setup() {
      return this.value.setup || {}
    },
    indent() {
      return +this.setup.treeIndent >= 0 ? +this.setup.treeIndent : 16
    },
    tree() {
      return !this.options.pager && getTableTreeConfig(this.setup)
    },
    paginated() {
      return this.options.dataType === 'staticData' && [1, '1', true, 'true'].includes(this.setup.pageEnabled)
    },
    pageSize() {
      const size = +this.setup.pageSize
      return Number.isInteger(size) && size > 0 ? size : 10
    },
    pager() {
      return (
        this.options.pager ||
        (this.paginated && { pageNo: this.pageNo, pageSize: this.pageSize, total: this.page.total })
      )
    },
    page() {
      if (!this.tree) {
        const start = (this.pageNo - 1) * this.pageSize
        const rows = this.paginated ? this.rows.slice(start, start + this.pageSize) : this.rows
        return { rows: rows.map((row) => ({ row })), total: this.rows.length }
      }
      const tree = buildTreeRows(this.rows, this.tree)
      const page = this.paginated ? pageTreeByRoots(tree.rows, this.pageNo, this.pageSize) : tree
      const collapsed = new Set(
        page.rows.filter((row) => row.hasChildren && this.collapsed(row)).map((row) => row.key)
      )
      return {
        rows: visibleTreeRows(page.rows, collapsed),
        total: page.total,
        hint: describeTreeIssues(tree.issues)
      }
    },
    rows() {
      const rows = this.options.staticData || this.options.rows || this.options.data || this.value.rows
      return Array.isArray(rows) ? rows : []
    },
    columns() {
      if (this.options.columns || this.value.columns) return this.options.columns || this.value.columns
      const first = this.rows[0] || {}
      return Object.keys(first).map((prop) => ({ prop, label: prop }))
    }
  },
  watch: {
    'setup.treeExpandDepth': 'resetTree',
    'setup.treeIdKey': 'resetTree',
    'setup.treeParentKey': 'resetTree',
    'options.dynamicData.setCode': 'resetTree',
    rows() {
      if (this.options.dataType === 'dynamicData') return
      this.resetTree()
    }
  },
  methods: {
    resetTree() {
      this.pageNo = 1
      this.toggled = []
    },
    changePage(page) {
      if (this.options.pager) this.$emit('page', page)
      else this.pageNo = page
    },
    collapsed(node) {
      const depth = Number(this.setup.treeExpandDepth)
      return (
        (Number.isInteger(depth) && depth >= 0 && node.depth >= depth) !== this.toggled.includes(node.key)
      )
    },
    toggle(node) {
      this.toggled = this.toggled.includes(node.key)
        ? this.toggled.filter((key) => key !== node.key)
        : [...this.toggled, node.key]
    }
  }
}
</script>
