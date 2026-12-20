<template>
  <div
    ref="chart"
    class="aj-chart"
    :style="{ height: height, width: '100%' }"
  />
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'AjFunnelChart',
  props: {
    options: { type: Object, default: () => ({}) },
    height: { type: String, default: '300px' }
  },
  data() {
    return { chart: null }
  },
  watch: {
    options: {
      deep: true,
      handler() {
        this.renderChart()
      }
    }
  },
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
    if (this.chart) this.chart.dispose()
  },
  methods: {
    renderChart() {
      if (!this.chart) return
      this.chart.setOption(
        Object.assign(
          {
            tooltip: { trigger: 'item' },
            series: [{ type: 'funnel', left: '10%', width: '80%', min: 0, max: 100, data: [] }]
          },
          this.options || {}
        ),
        true
      )
    },
    resize() {
      if (this.chart) this.chart.resize()
    }
  }
}
</script>

<style scoped>
.aj-chart {
  min-height: 120px;
}
</style>
