import BarChart from './BarChart'
import BarLineChart from './BarLineChart'
import FunnelChart from './FunnelChart'
import GaugeChart from './GaugeChart'
import LineChart from './LineChart'
import PieChart from './PieChart'
import RadarChart from './RadarChart'
import ScatterChart from './ScatterChart'
import WidgetImage from './WidgetImage.vue'
import WidgetTable from './WidgetTable.vue'
import WidgetText from './WidgetText.vue'
import WidgetUnsupported from './WidgetUnsupported.vue'
import GenericChart from './GenericChart.vue'

export const AJ_WIDGET_COMPONENTS = {
  bar: BarChart,
  barChart: BarChart,
  widgetBarchart: BarChart,
  widgetGradientColorBarchart: BarChart,
  widgetBarStackChart: BarChart,
  widgetBarCompareChart: BarChart,
  barLine: BarLineChart,
  barLineChart: BarLineChart,
  widgetBarlinechart: BarLineChart,
  widgetBarLineStackChart: BarLineChart,
  funnel: FunnelChart,
  funnelChart: FunnelChart,
  widgetFunnel: FunnelChart,
  gauge: GaugeChart,
  widgetGauge: GaugeChart,
  line: LineChart,
  lineChart: LineChart,
  widgetLinechart: LineChart,
  widgetLineStackChart: LineChart,
  widgetLineCompareChart: LineChart,
  pie: PieChart,
  pieChart: PieChart,
  widgetPiechart: PieChart,
  WidgetPiechart: PieChart,
  radar: RadarChart,
  radarChart: RadarChart,
  widgetRadar: RadarChart,
  scatter: ScatterChart,
  scatterChart: ScatterChart,
  widgetScatter: ScatterChart,
  widgetStat: require('./StatCard.vue').default,
  widgetText: WidgetText,
  widgetImage: WidgetImage,
  widgetTable: WidgetTable,
  WidgetTable,
  widgetHref: WidgetText,
  widgetMarquee: WidgetText,
  widgetNotification: WidgetText,
  widgetQrcode: WidgetImage,
  widgetBarcode: WidgetText,
  widgetHeatmap: GenericChart,
  widgetSankey: GenericChart,
  widgetSunburst: GenericChart,
  widgetTree: GenericChart,
  widgetTreemap: GenericChart,
  widgetWaterfall: GenericChart,
  widgetGraph: GenericChart,
  widgetBoxplot: GenericChart,
  widgetCandlestick: GenericChart,
  widgetCalendarHeatmap: GenericChart,
  widgetParallel: GenericChart,
  widgetThemeRiver: GenericChart,
  widgetPolarBar: GenericChart,
  widgetLineMap: GenericChart,
  widgetBarMap: GenericChart,
  widgetChinaMap: GenericChart,
  widgetMapV2Chart: GenericChart,
  widgetGlobalMap: GenericChart,
  widgetAirBubbleMap: GenericChart
}

export function resolveAjWidgetComponent(type) {
  const key = String(type || '')
    .replace(/[-_]/g, '')
    .toLowerCase()
  return widgetTypes.get(key) || WidgetUnsupported
}

const formWidgets = {
  WidgetInput: require('./form/WidgetInput.vue').default,
  WidgetSelect: require('./form/WidgetSelect.vue').default,
  WidgetButton: require('./form/WidgetButton.vue').default,
  WidgetFormTime: require('./form/WidgetFormTime.vue').default,
  AnjiSelect: require('./form/AnjiSelect.vue').default
}
Object.assign(AJ_WIDGET_COMPONENTS, formWidgets)

const widgetTypes = new Map(
  Object.entries(AJ_WIDGET_COMPONENTS).map(([key, component]) => [key.toLowerCase(), component])
)

export default AJ_WIDGET_COMPONENTS
