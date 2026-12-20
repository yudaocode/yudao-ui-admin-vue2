<template>
  <div class="aj-chart">
    <div
      ref="chart"
      style="width: 100%; height: 100%"
    />
    <el-alert
      v-if="error"
      :title="error"
      type="warning"
      :closable="false"
    />
  </div>
</template>
<script>
import * as echarts from 'echarts'
import { conversionCity, conversionProvince } from '../../core/maps/geo-coord'

function coordinate(row, key) {
  const lng = row[key ? key + 'Longitude' : 'longitude']
  const lat = row[key ? key + 'Latitude' : 'latitude']
  if (
    lng != null &&
    lat != null &&
    lng !== '' &&
    lat !== '' &&
    Number.isFinite(+lng) &&
    Number.isFinite(+lat) &&
    Math.abs(lng) <= 180 &&
    Math.abs(lat) <= 90
  ) { return [+lng, +lat] }
  const name = key ? row[key] : row.name || row.axis
  return (
    conversionCity[name] ||
    conversionProvince[name] ||
    conversionCity[name + '市'] ||
    conversionProvince[name + '省']
  )
}
import { loadMap, boundaryRegion } from '../../core/maps/map-loader'
export default {
  name: 'AjGenericChart',
  props: {
    options: { type: Object, default: () => ({}) },
    type: { type: String, required: true },
    value: { type: Object, required: true }
  },
  data() {
    return { error: '' }
  },
  watch: { options: { deep: true, handler: 'renderChart' }},
  mounted() {
    this.chart = echarts.init(this.$refs.chart)
    this.chart.on('click', (event) =>
      this.$emit('change', {
        ...event.data,
        name: event.name,
        axis: event.name,
        value: event.value,
        seriesName: event.seriesName
      })
    )
    this.renderChart()
    this.observer = new ResizeObserver(this.resize)
    this.observer.observe(this.$el)
  },
  beforeDestroy() {
    this.observer.disconnect()
    this.chart.dispose()
  },
  methods: {
    async renderChart() {
      const options = this.options
      const setup = this.value.setup || {}
      const type = this.type.replace(/-/g, '').toLowerCase()
      this.error = ''
      try {
        let config = options
        if (
          [
            'widgetglobalmap',
            'widgetmapv2chart',
            'widgetchinamap',
            'widgetlinemap',
            'widgetbarmap',
            'widgetairbubblemap'
          ].includes(type)
        ) {
          const name = type === 'widgetglobalmap' ? 'world' : setup.mapName || 'china'
          const map = await loadMap(name)
          if (this.chart.isDisposed() || options !== this.options) return
          const rows = Array.isArray(options.staticData) ? options.staticData : []
          const data = rows.map((row) => ({
            name: row.name || row.axis,
            value: row.value == null ? row.data : row.value
          }))
          config = {
            tooltip: { trigger: 'item' },
            visualMap: {
              min: 0,
              max: Math.max(1, ...data.map((row) => Number(row.value) || 0)),
              calculable: true
            },
            series: [{ type: 'map', map, roam: !!setup.roam, data: [...data, boundaryRegion()] }]
          }
          if (['widgetlinemap', 'widgetbarmap', 'widgetairbubblemap'].includes(type)) {
            const lines = type === 'widgetlinemap'
            const points = rows.flatMap((row) => {
              if (lines) {
                const from = coordinate(row, 'source')
                const to = coordinate(row, 'target')
                return from && to
                  ? [{ fromName: row.source, toName: row.target, coords: [from, to], value: row.value }]
                  : []
              }
              const point = coordinate(row)
              return point ? [{ name: row.name || row.axis, value: [...point, row.value ?? row.data] }] : []
            })
            const series = lines
              ? { type: 'lines', lineStyle: { curveness: 0.2 }, effect: { show: true }}
              : type === 'widgetbarmap'
                ? {
                  type: 'scatter',
                  symbol: 'rect',
                  symbolOffset: [0, '-50%'],
                  symbolSize: (val) => [8, Math.max(2, Math.min(100, +val[2]))]
                }
                : { type: 'effectScatter', symbolSize: (val) => Math.max(5, Math.min(50, Math.sqrt(+val[2]))) }
            config = {
              tooltip: {},
              geo: { map, roam: !!setup.roam, regions: [boundaryRegion()] },
              series: [{ ...series, coordinateSystem: 'geo', data: points }]
            }
          }
        }
        this.chart.setOption(config, true)
      } catch (e) {
        if (!this.chart.isDisposed() && options === this.options) this.error = e.message
      }
    },
    resize() {
      this.chart.resize()
    }
  }
}
</script>
<style scoped>
.aj-chart .el-alert {
  position: absolute;
  top: 0;
}
</style>
