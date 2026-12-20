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
  name: 'AjBarLineChart',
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
            tooltip: { trigger: 'axis' },
            legend: { data: [] },
            xAxis: { type: 'category', data: [] },
            yAxis: [{ type: 'value' }],
            series: [
              { type: 'bar', data: [] },
              { type: 'line', data: [] }
            ]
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
