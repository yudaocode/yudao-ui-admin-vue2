<template>
  <div
    v-loading="loading"
    class="app-container"
  >
    <el-alert
      v-if="error"
      type="error"
      :title="error"
      :closable="false"
    />
    <template v-else-if="design">
      <div class="tools">
        <el-upload
          v-hasPermi="['report:aj:dashboard:import']"
          action=""
          :auto-upload="false"
          :show-file-list="false"
          :on-change="upload"
          accept=".zip"
          style="display: inline-block"
        >
          <el-button size="small">导入 ZIP</el-button>
        </el-upload>
        <el-dropdown
          v-hasPermi="['report:aj:dashboard:export']"
          @command="download"
        >
          <el-button size="small">导出</el-button>
          <el-dropdown-menu slot="dropdown">
            <el-dropdown-item :command="0">不含数据集</el-dropdown-item>
            <el-dropdown-item :command="1">包含数据集</el-dropdown-item>
            <el-dropdown-item :command="2">完整包</el-dropdown-item>
          </el-dropdown-menu>
        </el-dropdown>
        <el-button
          v-for="tool in tools"
          :key="tool.type"
          size="small"
          @click="add(tool)"
        >
          {{ tool.label }}
        </el-button>
        <el-button
          v-hasPermi="['report:aj:dashboard:design']"
          type="primary"
          :loading="saving"
          @click="save"
        >
          保存
        </el-button>
      </div>
      <div class="layout">
        <div class="stage">
          <div
            class="canvas"
            :style="canvasStyle"
            @mousedown.self="selected = null"
          >
            <div
              v-for="(widget, i) in design.widgets"
              :key="i"
              class="widget"
              :class="{ active: widget === selected }"
              :style="styleFor(widget.value.position)"
              @mousedown.prevent="drag($event, widget)"
            >
              <component
                :is="resolve(widget.type)"
                :type="widget.type"
                :options="options[i]"
                :value="widget.value"
                style="width: 100%; height: 100%; pointer-events: none"
              />
            </div>
          </div>
        </div>
        <el-form
          label-position="top"
          size="small"
        >
          <el-form-item label="画布缩放"><el-slider
            v-model="zoom"
            :min="10"
            :max="150"
          /></el-form-item>
          <template v-if="selected">
            <el-form-item
              v-for="(label, key) in fields"
              :key="key"
              :label="label"
            >
              <el-input-number
                v-model="selected.value.position[key]"
                :min="['width', 'height'].includes(key) ? 1 : 0"
              />
            </el-form-item>
            <el-form-item
              v-if="selected.type === 'widget-text'"
              label="文本内容"
            >
              <el-input v-model="selected.value.setup.text" />
            </el-form-item>
            <el-form-item label="数据集">
              <el-select
                :value="selected.value.data.dynamicData && selected.value.data.dynamicData.setCode"
                filterable
                clearable
                placeholder="选择数据集"
                @change="bind"
              >
                <el-option
                  v-for="item in sets"
                  :key="item.code"
                  :label="item.name"
                  :value="item.code"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="组件数据">
              <el-input
                v-model="draft"
                type="textarea"
                :rows="7"
                @input="editData"
              />
            </el-form-item>
            <el-button @click="duplicate">复制</el-button>
            <el-button
              type="danger"
              @click="remove"
            >删除</el-button>
          </template>
          <template v-else>
            <el-form-item label="画布宽度">
              <el-input-number
                v-model="design.dashboard.width"
                :min="1"
              />
            </el-form-item>
            <el-form-item label="画布高度">
              <el-input-number
                v-model="design.dashboard.height"
                :min="1"
              />
            </el-form-item>
            <el-form-item label="背景色">
              <el-color-picker v-model="design.dashboard.backgroundColor" />
            </el-form-item>
          </template>
        </el-form>
      </div>
    </template>
  </div>
</template>
<script>
import { checkPermi } from '@/utils/permission'
import { getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { saveAs } from 'file-saver'
import { generateUUID } from '@/utils'
import * as Api from '@/api/report/ajreport/dashboard'
import { parseContent, widgetOptions } from '../components/content'
import { resolveAjWidgetComponent } from '../components/widgets/vue2'
export default {
  name: 'ReportAjDashboardDesigner',
  beforeRouteUpdate(to, from, next) {
    this.leave(next)
  },
  beforeRouteLeave(to, from, next) {
    this.leave(next)
  },
  data() {
    return {
      design: null,
      sets: [],
      selected: null,
      draft: '',
      invalid: false,
      zoom: 50,
      loading: false,
      saving: false,
      error: '',
      reportId: null,
      version: null,
      fields: { left: '左边距', top: '上边距', width: '宽度', height: '高度' },
      tools: [
        { label: '文本', type: 'widget-text' },
        { label: '柱状图', type: 'widget-barchart' },
        { label: '折线图', type: 'widget-linechart' },
        { label: '饼图', type: 'widget-piechart' },
        { label: '表格', type: 'widget-table' },
        { label: '漏斗图', type: 'widget-funnel' },
        { label: '矩形树图', type: 'widget-treemap' },
        { label: '旭日图', type: 'widget-sunburst' },
        { label: '树图', type: 'widget-tree' },
        {
          label: '热力图',
          type: 'widget-heatmap',
          rows: [
            { x: '一月', y: '销售额', value: 12 },
            { x: '二月', y: '销售额', value: 25 }
          ]
        },
        { label: '桑基图', type: 'widget-sankey', rows: [{ source: '访问', target: '购买', value: 12 }] },
        { label: '全国地图', type: 'widget-china-map' },
        { label: '世界地图', type: 'widget-global-map' }
      ]
    }
  },
  computed: {
    reportCode() {
      return this.$route.query.reportCode
    },
    options() {
      return this.design.widgets.map(widgetOptions)
    },
    canvasStyle() {
      const d = this.design.dashboard
      return {
        width: d.width + 'px',
        height: d.height + 'px',
        backgroundColor: d.backgroundColor,
        transform: 'scale(' + this.zoom / 100 + ')'
      }
    }
  },
  watch: {
    selected(widget) {
      this.draft = widget ? JSON.stringify(widget.value.data || {}, null, 2) : ''
      this.invalid = false
    }
  },
  created() {
    this.load(this.reportCode)
  },
  beforeDestroy() {
    this.stopDrag()
  },
  methods: {
    leave(next) {
      if (this.saving) return next(false)
      if (this.invalid || (this.design && JSON.stringify(this.design) !== this.saved)) {
        return this.$confirm('当前大屏尚未保存，确认离开？')
          .then(() => next())
          .catch(() => next(false))
      }
      next()
    },
    resolve: resolveAjWidgetComponent,
    styleFor(p) {
      return { left: p.left + 'px', top: p.top + 'px', width: p.width + 'px', height: p.height + 'px' }
    },
    async upload(file) {
      if (
        !(await this.$confirm('导入将覆盖当前大屏，是否继续？')
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      this.loading = true
      try {
        await Api.importDashboard(this.reportCode, file.raw)
        await this.load(this.reportCode)
      } catch (e) {
        if (e.message) this.$message.error(e.message)
      } finally {
        this.loading = false
      }
    },
    async download(showDataSet) {
      if (showDataSet === 2 && !checkPermi(['report:aj:data-set:query'])) {
        return this.$message.warning('完整包需要数据集查询权限')
      }
      const reportCode = this.reportCode
      const blob = await Api.exportDashboard({ reportCode, showDataSet })
      saveAs(blob, reportCode + '.zip')
    },
    bind(code) {
      const data = this.selected.value.data
      this.$set(data, 'dataType', code ? 'dynamicData' : 'staticData')
      this.$set(data, 'dynamicData', {
        contextData: {},
        ...data.dynamicData,
        setCode: code,
        chartType: this.selected.type
      })
      this.draft = JSON.stringify(data, null, 2)
      this.invalid = false
    },
    async load(code) {
      if (!checkPermi(['report:aj:dashboard:design'])) {
        this.error = '没有设计权限'
        return
      }
      this.error = ''
      this.selected = null
      this.design = null
      if (!code) {
        this.error = '缺少报表编码'
        return
      }
      this.loading = true
      try {
        const { data } = await Api.getDashboardDesign(code)
        if (code !== this.reportCode) return
        if (!data || data.reportId == null || data.version == null) throw new Error('未找到报表或版本号')
        this.reportId = data.reportId
        this.version = data.version
        if (checkPermi(['report:aj:data-set:query'])) {
          getSimpleDataSetList()
            .then((res) => {
              this.sets = res.data || []
            })
            .catch(() => {})
        }
        this.design = parseContent(data.content)
        this.saved = JSON.stringify(this.design)
      } catch (e) {
        this.error = e.message || '设计内容加载失败'
      } finally {
        this.loading = false
      }
    },
    add(tool) {
      const text = tool.type === 'widget-text'
      const width = Math.min(420, this.design.dashboard.width)
      const height = Math.min(text ? 80 : 300, this.design.dashboard.height)
      const positions = this.design.widgets.map((item) => item.value.position)
      let left = 0
      let top = 0
      for (const y of [0, ...positions.map((p) => Number(p.top) + Number(p.height) + 12)]) {
        if (y + height > this.design.dashboard.height) continue
        const x = [0, ...positions.map((p) => Number(p.left) + Number(p.width) + 12)].find(
          (x) =>
            x + width <= this.design.dashboard.width &&
            positions.every(
              (p) =>
                x + width <= p.left ||
                y + height <= p.top ||
                x >= Number(p.left) + Number(p.width) ||
                y >= Number(p.top) + Number(p.height)
            )
        )
        if (x !== undefined) {
          left = x
          top = y
          break
        }
      }
      this.insert({
        type: tool.type,
        value: {
          position: { left, top, width, height },
          setup: { text: tool.label, fontSize: 28, fontColor: '#ffffff' },
          data: {
            dataType: 'staticData',
            staticData:
              tool.rows ||
              (text
                ? ''
                : [
                  { axis: '一月', data: 12 },
                  { axis: '二月', data: 25 }
                ])
          },
          collapse: {}
        }
      })
    },
    insert(widget) {
      widget.value.setup.widgetId = generateUUID()
      widget.value.setup.widgetCode = widget.type
      this.design.widgets.push(widget)
      this.selected = widget
    },
    duplicate() {
      const copy = JSON.parse(JSON.stringify(this.selected))
      copy.value.position.left += 20
      copy.value.position.top += 20
      this.insert(copy)
    },
    remove() {
      this.design.widgets.splice(this.design.widgets.indexOf(this.selected), 1)
      this.selected = null
    },
    editData(value) {
      try {
        const data = JSON.parse(value)
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error()
        this.$set(this.selected.value, 'data', data)
        this.invalid = false
      } catch (e) {
        this.invalid = true
      }
    },
    drag(event, widget) {
      this.selected = widget
      const pos = widget.value.position
      const { left, top } = pos
      this.move = (e) => {
        pos.left = Math.max(0, Math.round(Number(left) + ((e.clientX - event.clientX) * 100) / this.zoom))
        pos.top = Math.max(0, Math.round(Number(top) + ((e.clientY - event.clientY) * 100) / this.zoom))
      }
      document.addEventListener('mousemove', this.move)
      document.addEventListener('mouseup', this.stopDrag)
    },
    stopDrag() {
      document.removeEventListener('mousemove', this.move)
      document.removeEventListener('mouseup', this.stopDrag)
    },
    async save() {
      if (this.invalid) return this.$message.error('组件数据必须是 JSON 对象')
      if (this.saving || !this.design || !checkPermi(['report:aj:dashboard:design'])) return
      const content = JSON.stringify(this.design)
      this.saving = true
      const { reportCode, reportId, version } = this
      try {
        const result = await Api.designDashboard({
          reportCode,
          reportId,
          version,
          content
        })
        if (reportCode === this.reportCode) {
          this.version = result.data
          this.saved = content
          this.$message.success('保存成功')
        }
      } catch (error) {
        if (error.message) this.$message.error(error.message)
      } finally {
        this.saving = false
      }
    }
  }
}
</script>
<style scoped>
.tools {
  margin-bottom: 16px;
}
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220px;
  gap: 18px;
}
.stage {
  height: 70vh;
  overflow: auto;
  background: #eee;
}
.canvas {
  position: relative;
  transform-origin: 0 0;
}
.widget {
  position: absolute;
  cursor: move;
}
.active {
  outline: 3px solid #409eff;
}
</style>
