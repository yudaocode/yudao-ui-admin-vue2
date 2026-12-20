<template>
  <div
    v-loading="loading"
    class="viewer"
    :style="{ backgroundColor: dashboard.backgroundColor }"
  >
    <el-empty
      v-if="error"
      :description="error"
    />
    <div
      v-else
      :style="wrapperStyle"
    >
      <div
        class="canvas"
        :style="canvasStyle"
      >
        <component
          :is="resolveWidget(widget.type)"
          v-for="(widget, index) in widgets"
          :key="widget.value.setup.widgetId || index"
          :type="widget.type"
          :options="options[index]"
          :value="isField(widget) ? widget.input : widget.value"
          :style="widgetStyle(widget.value.position)"
          @change="link(widget, $event)"
          @click="submitFilters(widget)"
          @page="fetchRows(widget, $event)"
        />
      </div>
    </div>
  </div>
</template>
<script>
import { checkPermi } from '@/utils/permission'
import { increaseReportViewCount } from '@/api/report/ajreport/report'
import * as Api from '@/api/report/ajreport/dashboard'
import { resolveAjWidgetComponent } from '../components/widgets/vue2'
import { parseContent, widgetOptions } from '../components/content'

export default {
  name: 'ReportAjDashboardViewer',
  props: {
    share: { type: Function, default: null },
    reportCode: { type: String, default: '' },
    reportType: { type: String, default: '' }
  },
  data() {
    return { dashboard: {}, widgets: [], loading: false, error: '', width: 0, height: 0 }
  },
  computed: {
    options() {
      return this.widgets.map(widgetOptions)
    },
    fit() {
      const modes = ['contain', 'width', 'height', 'fill', 'fluid']
      const override = this.$route.query.ajDashboardFit
      return modes.includes(override) ? override : modes[this.dashboard.fitMode - 1] || 'contain'
    },
    scale() {
      const x = this.width / (this.dashboard.width || 1920)
      const y = this.height / (this.dashboard.height || 1080)
      if (this.fit === 'fill') return [x, y]
      if (this.fit === 'fluid') return [1, 1]
      const ratio = this.fit === 'width' ? x : this.fit === 'height' ? y : Math.min(x, y)
      return [ratio, ratio]
    },
    wrapperStyle() {
      return {
        margin: 'auto',
        flexShrink: 0,
        overflow: 'hidden',
        width: this.fit === 'fluid' ? '100%' : this.dashboard.width * this.scale[0] + 'px',
        height: this.dashboard.height * this.scale[1] + 'px'
      }
    },
    canvasStyle() {
      const { width, height, backgroundImageUrl } = this.dashboard
      return {
        width: this.fit === 'fluid' ? '100%' : width + 'px',
        height: height + 'px',
        transform: 'scale(' + this.scale.join(',') + ')',
        backgroundImage: backgroundImageUrl ? 'url(' + JSON.stringify(backgroundImageUrl) + ')' : 'none'
      }
    }
  },

  mounted() {
    this.resize()
    window.addEventListener('resize', this.resize)
    this.start()
  },
  beforeDestroy() {
    clearTimeout(this.timer)
    window.removeEventListener('resize', this.resize)
  },
  methods: {
    resolveWidget: resolveAjWidgetComponent,
    resize() {
      this.width = this.$el.clientWidth
      this.height = this.$el.clientHeight
    },
    widgetStyle(position) {
      const ratio = this.fit === 'fluid' ? this.width / this.dashboard.width : 1
      return {
        position: 'absolute',
        left: (Number(position.left) || 0) * ratio + 'px',
        top: (Number(position.top) || 0) + 'px',
        width: (Number(position.width) || 300) * ratio + 'px',
        height: (Number(position.height) || 180) + 'px',
        zIndex: position.zIndex
      }
    },
    async start() {
      if (!this.share && !checkPermi(['report:aj:dashboard:query', 'report:aj:dashboard:design'])) {
        this.error = '没有访问权限'
        return
      }
      clearTimeout(this.timer)
      this.dashboard = {}
      this.widgets = []
      this.error = ''
      this.loading = true
      try {
        const route = this.$route
        const code = this.share
          ? 'shared'
          : this.reportCode ||
            route.query.reportCode ||
            (route.params.id && (await Api.getDashboard(route.params.id)).data.code)
        if (!code) throw new Error('未找到大屏编码')
        if (route === this.$route) await this.reload(code)
      } catch (e) {
        this.error = e.message || '大屏加载失败'
      } finally {
        this.loading = false
      }
    },
    isField(widget) {
      return /^(widget(input|select|formtime)|anjiselect)$/.test(widget.type.replace(/-/g, '').toLowerCase())
    },
    submitFilters(widget) {
      const filters = { ...widget.filters }
      const target = String(widget.value.setup.widgetId)
      for (const source of this.widgets) {
        for (const rule of source.value.setup.componentLinkage || []) {
          if (String(rule.widgetValue).split('-$-')[0] !== target) continue
          for (const { targetKey } of rule.paramsConfig || []) {
            if (targetKey && (filters[targetKey] == null || filters[targetKey] === '')) {
              return this.$message.warning('请填写所有必填字段')
            }
          }
        }
      }
      this.link(widget, filters)
    },
    link(source, event, visited = new Set()) {
      if (visited.has(source)) return
      visited.add(source)
      if (this.isField(source)) source.input = event.value
      for (const rule of source.value.setup.componentLinkage || []) {
        const id = String(rule.widgetValue).split('-$-')[0]
        const target = this.widgets.find((item) => String(item.value.setup.widgetId) === id)
        if (!target || visited.has(target)) continue
        for (const { originKey, targetKey } of rule.paramsConfig || []) {
          if (targetKey && event && Object.prototype.hasOwnProperty.call(event, originKey)) {
            this.$set(target.filters, targetKey, event[originKey])
          }
        }
        if (
          /^(widget-?select|anji-?select)$/i.test(target.type) &&
          target.value.data.dataType === 'dynamicData' &&
          target.input != null &&
          target.input !== ''
        ) {
          this.link(target, { value: '', label: '' }, visited)
        }
        if (!/^widget-?button$/i.test(target.type)) this.fetchRows(target)
      }
    },
    async fetchRows(widget, pageNo = 1) {
      const config = widget.value.data
      if (config.dataType !== 'dynamicData' || !config.dynamicData || !config.dynamicData.setCode) return
      if (widget.fetching) {
        widget.nextPage = pageNo
        return
      }
      const params = { ...config.dynamicData }
      delete params.fieldMapping
      delete params.reportCode
      const contextData = { ...params.contextData }
      const query = this.$route.query
      const dotted = Object.keys(query).some((key) => key.includes('.'))
      for (const [key, value] of Object.entries(query)) {
        if (dotted) {
          if (key.startsWith(params.setCode + '.')) contextData[key.slice(params.setCode.length + 1)] = value
        } else if (key !== 'ajDashboardFit') contextData[key] = value
      }
      for (const key of Object.keys(widget.filters)) {
        if (!['__proto__', 'prototype', 'constructor'].includes(key)) contextData[key] = widget.filters[key]
      }
      params.contextData = contextData
      const setup = widget.value.setup
      const paged =
        widget.type.replace(/-/g, '').toLowerCase() === 'widgettable' &&
        [1, '1', true, 'true'].includes(setup.pageEnabled)
      const pageSize = Number.isInteger(+setup.pageSize) && +setup.pageSize > 0 ? +setup.pageSize : 10
      if (paged) Object.assign(contextData, { pageNo, pageSize })
      widget.fetching = true
      try {
        const result = this.share
          ? await this.share(paged ? 'dashboard-data-page' : 'dashboard-data', params)
          : await (paged ? Api.getDashboardDataPage : Api.getDashboardData)(
            {
              ...params,
              reportCode: this.currentCode
            },
            true
          )
        if (this._isDestroyed) return
        this.$set(config, 'staticData', paged ? result.data.list : result.data)
        if (paged) this.$set(config, 'pager', { pageNo, pageSize, total: result.data.total })
      } catch (e) {
        if (!this._isDestroyed) this.$message.warning((setup.name || params.setCode) + ' 取数失败')
      } finally {
        widget.fetching = false
        if (widget.nextPage && !this._isDestroyed) {
          const page = widget.nextPage
          widget.nextPage = null
          await this.fetchRows(widget, page)
        }
      }
    },
    async reload(code) {
      const route = this.$route
      try {
        const { data } = this.share ? await this.share('dashboard') : await Api.getDashboardDesign(code)
        if (!data || !data.content) throw new Error('大屏尚未设计')
        const { dashboard, widgets } = parseContent(data.content)
        this.currentCode = code
        await Promise.all(
          widgets.map((widget) => {
            const previous = this.widgets.find(
              (w) => w.value.setup.widgetId && w.value.setup.widgetId === widget.value.setup.widgetId
            )
            widget.filters = previous ? previous.filters : {}
            widget.input = previous
              ? previous.input
              : widget.value.setup.defaultValue ?? (/form-?time/i.test(widget.type) ? [] : '')
            const pager = previous && previous.value.data.pager
            return this.fetchRows(widget, pager && pager.pageNo)
          })
        )
        if (this._isDestroyed || route !== this.$route) return
        if (!this.share && this.viewed !== code) {
          this.viewed = code
          increaseReportViewCount(code).catch(() => {})
        }
        this.dashboard = dashboard
        this.widgets = widgets
        this.error = ''
      } catch (e) {
        if (!this.widgets.length && route === this.$route) this.error = e.message || '大屏读取失败'
      } finally {
        if (!this._isDestroyed && route === this.$route && this.dashboard.refreshSeconds > 0) {
          this.timer = setTimeout(() => this.reload(code), this.dashboard.refreshSeconds * 1000)
        }
      }
    }
  }
}
</script>
<style scoped>
.viewer {
  height: calc(100vh - 84px);
  overflow: auto;
  display: flex;
}
.canvas {
  position: relative;
  background-size: 100% 100%;
  transform-origin: 0 0;
}
</style>
