import escape from 'lodash/escape'
import { buildTreeRows, nestTreeRows } from './table-tree'
import { buildSankeyData, buildTreemapData, toNumber, toName } from './flow-chart-data'
import {
  buildWaterfallData,
  toWaterfallSeries,
  buildGraphData,
  buildBoxplotData,
  buildCandlestickData,
  buildCalendarHeatmapData,
  buildParallelData,
  buildThemeRiverData,
  buildPolarBarData
} from './stat-chart-data'

export function parseContent(content) {
  const design = content
    ? JSON.parse(content)
    : { dashboard: { width: 1920, height: 1080, backgroundColor: '#0b1530' }, widgets: [] }
  if (
    !design ||
    !design.dashboard ||
    !Array.isArray(design.widgets) ||
    design.widgets.some((item) => !item || typeof item !== 'object')
  ) {
    throw new Error('无效的大屏设计内容')
  }
  if (!(design.dashboard.width > 0)) design.dashboard.width = 1920
  if (!(design.dashboard.height > 0)) design.dashboard.height = 1080
  design.widgets.forEach((item) => {
    item.value = { setup: {}, position: {}, data: {}, collapse: {}, ...item.value }
  })
  return design
}

function valueAxis(setup, side) {
  const read = (key) => setup[key + 'Y' + side]
  const limit = (value, special) => {
    if (value === special) return special
    if (value == null || String(value).trim() === '' || !Number.isFinite(+value)) return null
    return +value
  }
  return {
    type: 'value',
    position: read('position') || side.toLowerCase(),
    name: read('textName') || '',
    show: read('isShow') !== false,
    scale: !!read('scale'),
    offset: read('offset') || 0,
    min: limit(read('min'), 'dataMin'),
    max: limit(read('max'), 'dataMax'),
    splitNumber: read('splitNumber') || 5,
    nameLocation: read('nameLocation') || 'end',
    nameTextStyle: {
      color: read('nameColor'),
      fontSize: read('nameFontSize'),
      fontWeight: read('nameFontWeight'),
      fontStyle: read('nameFontStyle'),
      fontFamily: read('nameFontFamily')
    },
    axisLabel: {
      show: read('isShowAxisLabel') !== false,
      rotate: read('textAngle') || 0,
      color: read('textColor'),
      fontSize: read('textFontSize'),
      fontWeight: read('textFontWeight'),
      fontStyle: read('textFontStyle'),
      fontFamily: read('textFontFamily')
    },
    axisLine: {
      show: read('isShowAxisLine') !== false,
      lineStyle: { color: read('lineColor'), width: read('lineWidth') }
    },
    axisTick: { show: read('isShowAxisLine') !== false },
    splitLine: {
      show: read('isShowSplitLine') ?? side === 'Left',
      lineStyle: { color: read('splitLineColor'), width: read('splitLineFontWidth') }
    }
  }
}

function stackAxes(type, setup, series, categories) {
  const xAxis = { type: 'category', data: categories }
  const names = String(setup.legendName || '').split('|')
  const options = {
    tooltip: { trigger: 'axis', show: setup.isShowTooltip !== false },
    legend: { show: setup.isShowLegend !== false },
    series: series.map((item, i) => ({ ...item, name: names[i]?.trim() || item.name }))
  }
  if (!type.startsWith('widgetbarline')) return { ...options, xAxis, yAxis: { type: 'value' }}
  xAxis.position = setup.positionX || 'bottom'
  const positions = { bottom: 'left', top: 'right', left: 'bottom', right: 'top' }
  const axes = [valueAxis(setup, 'Left'), valueAxis(setup, 'Right')]
  const vertical = type === 'widgetbarlinechart' && setup.verticalShow
  return {
    ...options,
    xAxis: vertical
      ? axes.map((axis, i) => ({ ...axis, position: positions[axis.position] || (i ? 'top' : 'bottom') }))
      : xAxis,
    yAxis: vertical ? { ...xAxis, position: positions[xAxis.position] || 'left' } : axes,
    series: options.series.map((item) => ({
      ...item,
      [vertical ? 'xAxisIndex' : 'yAxisIndex']: item.type === 'line' ? 1 : 0
    }))
  }
}

export function widgetOptions(widget) {
  const base = buildWidgetOptions(widget)
  if (!Array.isArray(base?.series)) return base
  const options = { ...base }
  const { setup } = widget.value
  const type = widget.type.replace(/-/g, '').toLowerCase()
  if (
    setup.verticalShow &&
    ['widgetbarchart', 'widgetbarstackchart', 'widgetlinestackchart', 'widgetgradientcolorbarchart'].includes(
      type
    ) &&
    base.xAxis?.type === 'category'
  ) {
    options.xAxis = { ...base.yAxis, type: 'value' }
    options.yAxis = { ...base.xAxis, type: 'category' }
  }
  if (type === 'widgetgradientcolorbarchart') {
    const color = {
      type: 'linear',
      x: 0,
      y: setup.verticalShow ? 0 : 1,
      x2: setup.verticalShow ? 1 : 0,
      y2: 0,
      colorStops: [
        { offset: 0, color: setup.bar0color || 'rgba(0,244,255,1)' },
        { offset: 1, color: setup.bar100color || 'rgba(255, 69, 0, 1)' }
      ]
    }
    options.series = base.series.map((item) => ({
      ...item,
      itemStyle: {
        ...item.itemStyle,
        color,
        borderRadius: setup.radius,
        shadowColor: setup.shadowColor,
        shadowBlur: setup.shadowBlur
      }
    }))
  }
  if (type === 'widgetradar' && Array.isArray(base.series[0]?.data)) {
    options.legend = { ...base.legend, data: base.series[0].data.map((item) => item.name) }
  }
  if (setup.isShowTooltip != null) options.tooltip = { ...options.tooltip, show: setup.isShowTooltip }
  if (setup.isShowLegend != null) options.legend = { ...options.legend, show: setup.isShowLegend }
  return options
}

function buildWidgetOptions(widget) {
  const { data, setup } = widget.value
  const rows = data.staticData

  const type = widget.type
    .replace(/-/g, '')
    .toLowerCase()
    .replace('widgetgradientcolorbarchart', 'widgetbarchart')
  if (['widgetinput', 'widgetbutton', 'widgetformtime'].includes(type)) {
    return { ...setup, options: Array.isArray(rows) ? rows : setup.options }
  }
  if (!Array.isArray(rows)) {
    return ['widgetselect', 'anjiselect'].includes(type) ? setup : widget.options || data
  }
  const dynamic = (data.dataType === 'dynamicData' && data.dynamicData) || {}
  const grouped = /stack|compare/.test(type)
  const roles =
    grouped && !dynamic.chartProperties && rows[0]?.axis !== undefined && rows[0]?.name !== undefined
      ? type.includes('barlinestack')
        ? { axis: 'xAxis', name: 'yAxis', bar: 'bar', line: 'line' }
        : { axis: 'xAxis', name: 'yAxis', data: type.startsWith('widgetline') ? 'line' : 'bar' }
      : dynamic.chartProperties || {}
  const fields = Object.keys(roles)
  const axisField = fields.find((key) => String(roles[key]).startsWith('xAxis'))
  const mapped = rows.map((row) => {
    if (!fields.length) return row
    return Object.fromEntries(fields.map((field) => [roles[field], row[field]]))
  })
  const first = mapped[0] || {}
  const scalar = first.value ?? first.data ?? Object.values(first)[0] ?? ''
  if (['widgettext', 'widgetmarquee', 'widgetnotification', 'widgethref'].includes(type)) {
    return { ...data, staticData: scalar }
  }
  if (['widgetselect', 'anjiselect'].includes(type)) return { ...setup, options: mapped }
  if (type === 'widgetstat') {
    return { label: first.label || first.name || setup.name, value: scalar, trend: first.trend }
  }
  if (
    (type.endsWith('map') || type === 'widgetmapv2chart') &&
    !type.includes('heatmap') &&
    type !== 'widgettreemap'
  ) {
    return { ...data, staticData: mapped }
  }
  if (type === 'widgetradar') {
    const configured = Array.isArray(setup.dynamicAddRadar)
      ? setup.dynamicAddRadar.filter((item) => item?.key)
      : []
    const keys = configured.length
      ? configured.map((item) => item.key)
      : fields.length
        ? fields.filter((key) => roles[key] === 'radar')
        : Object.keys(first).filter((key) => key !== 'name')
    const name = fields.find((key) => roles[key] === 'name') || 'name'
    const names = String(setup.legendName || '').split('|')
    const indicator = keys.map((key, index) => ({
      name: dynamic.fieldMapping?.find((m) => m.field === key)?.alias || configured[index]?.name || key,
      max: configured[index]?.max ?? rows.reduce((max, row) => Math.max(max, Number(row[key]) || 0), 1)
    }))
    return {
      tooltip: { show: setup.isShowTooltip !== false },
      legend: { show: setup.isShowLegend !== false },
      radar: { indicator },
      series: [
        {
          type: 'radar',
          data: rows.map((row, i) => ({
            name: names[i]?.trim() || row[name],
            value: keys.map((key) => row[key])
          }))
        }
      ]
    }
  }
  if (grouped && axisField && fields.some((key) => roles[key] === 'yAxis')) {
    const group = fields.find((key) => roles[key] === 'yAxis')
    const categories = [...new Set(rows.map((row) => row[axisField]))]
    const groups = [...new Set(rows.map((row) => row[group]))]
    const series = fields
      .filter((key) => key !== group && key !== axisField)
      .flatMap((key) =>
        groups.map((name) => {
          const values = new Map(
            rows.filter((row) => row[group] === name).map((row) => [row[axisField], row[key]])
          )
          return {
            name: String(name),
            stack:
              type.includes('stack') && !(type.includes('barlinestack') && roles[key] === 'line')
                ? 'total'
                : undefined,
            type: roles[key] === 'line' || type === 'widgetlinestackchart' ? 'line' : 'bar',
            data: categories.map((axis) =>
              values.has(axis) ? values.get(axis) : setup.missingAsEmpty ? '-' : 0
            )
          }
        })
      )
    return stackAxes(type, setup, series, categories)
  }
  if (type === 'widgetgauge') return { series: [{ type: 'gauge', data: [{ value: Number(scalar) || 0 }] }] }
  if (type === 'widgettable') {
    return {
      ...data,
      staticData: rows,
      columns: rows.length
        ? Object.keys(rows[0]).map((prop) => ({
          prop,
          label: (dynamic.fieldMapping || []).find((m) => m.field === prop)?.alias || prop
        }))
        : data.columns
    }
  }
  if (axisField && /widget(bar|line|scatter|stack)/.test(type)) {
    const series = fields
      .filter((key) => key !== axisField)
      .map((field) => {
        const label = (dynamic.fieldMapping || []).find((item) => item.field === field)
        const kind = type.startsWith('widgetline') ? 'line' : type === 'widgetscatter' ? 'scatter' : 'bar'
        return {
          name: label?.alias || field,
          stack:
            type.includes('stack') && !(type.includes('barlinestack') && roles[field] === 'line')
              ? 'total'
              : undefined,
          type: ['line', 'bar', 'scatter'].includes(roles[field]) ? roles[field] : kind,
          data: rows.map((row) => row[field])
        }
      })
    return stackAxes(
      type,
      setup,
      series,
      rows.map((row) => row[axisField])
    )
  }
  if (type === 'widgetsankey') {
    const { nodes, links } = buildSankeyData(mapped)
    return { tooltip: {}, series: [{ type: 'sankey', data: nodes, links }] }
  }
  if (['widgettreemap', 'widgettree', 'widgetsunburst'].includes(type) && first.path != null) {
    return { tooltip: {}, series: [{ type: type.slice(6), data: buildTreemapData(mapped, setup.separator) }] }
  }
  if (type === 'widgetgraph') {
    const { nodes, links, categories } = buildGraphData(mapped)
    return {
      tooltip: {},
      series: [{ type: 'graph', layout: 'force', roam: true, data: nodes, links, categories }]
    }
  }
  if (type === 'widgettree' && first.id != null) {
    const tree = buildTreeRows(mapped, { idKey: 'id', parentKey: 'parent' })
    const roots = nestTreeRows(tree.rows, ({ row, key }) => {
      const value = toNumber(row.value)
      return { name: toName(row.name) || key, ...(Number.isFinite(value) ? { value } : {}) }
    })
    const data = roots.length > 1 ? [{ name: setup.treeRootName || '全部', children: roots }] : roots
    const LABEL_POSITION = {
      LR: ['left', 'right'],
      RL: ['right', 'left'],
      TB: ['top', 'bottom'],
      BT: ['bottom', 'top']
    }
    const radial = setup.treeLayout === 'radial'
    const orient = Object.hasOwnProperty.call(LABEL_POSITION, setup.treeOrient) ? setup.treeOrient : 'LR'
    const [labelPosition, leafPosition] = radial ? [] : LABEL_POSITION[orient]
    const depth = Number(setup.treeInitialDepth)
    const color = setup.customColor?.find((item) => item?.color)?.color
    return {
      title: {
        text: setup.text,
        show: setup.isShowTitle,
        left: setup.titleLeft,
        top: (setup.titleTop ?? 2) + '%',
        textStyle: { color: setup.textColor, fontSize: setup.textFontSize }
      },
      tooltip: {
        trigger: 'item',
        show: setup.isShowTooltip,
        backgroundColor: setup.tooltipBackgroundColor,
        borderColor: setup.tooltipBackgroundColor,
        textStyle: { color: setup.tooltipColor, fontSize: setup.tooltipFontSize },
        confine: true,
        formatter(params) {
          const path = (params.treeAncestors || [])
            .slice(1)
            .map((item) => item.name)
            .join(' / ')
          const value = params.value == null ? '' : '：' + params.value
          return escape((path || params.name) + value)
        }
      },
      series: [
        {
          itemStyle: color ? { color, borderColor: color } : undefined,
          type: 'tree',
          data,
          layout: radial ? 'radial' : 'orthogonal',
          orient,
          // ECharts 只有正交布局支持折线，径向布局固定曲线
          edgeShape: !radial && setup.treeEdgeShape === 'polyline' ? 'polyline' : 'curve',
          // 小于 0 或未配置时全部展开
          initialTreeDepth: Number.isInteger(depth) && depth >= 0 ? depth : -1,
          expandAndCollapse: setup.treeExpand !== false,
          roam: !!setup.treeRoam,
          symbolSize: setup.treeSymbolSize ?? 8,
          left: setup.marginLeft,
          right: setup.marginRight,
          top: setup.marginTop,
          bottom: setup.marginBottom,

          lineStyle: { color: setup.treeLineColor || '#4a6b8a', width: 1.5 },
          label: {
            show: setup.isShow !== false,
            position: labelPosition,
            color: setup.fontColor,
            fontSize: setup.fontSize,
            formatter: (params) =>
              setup.isShowValue && params.value !== undefined && params.value !== null
                ? `${params.name}\n${params.value}`
                : params.name
          },
          leaves: { label: { position: leafPosition }},
          emphasis: { focus: 'descendant' }
        }
      ]
    }
  }
  if (type === 'widgetparallel') {
    const name = fields.find((key) => roles[key] === 'name')
    const axesFields = fields
      .filter((key) => roles[key] === 'axis')
      .map((name, index) => ({ name, key: 'axis' + index }))
    const parallelRows = rows.map((row) =>
      Object.fromEntries([['name', row[name]], ...axesFields.map((axis) => [axis.key, row[axis.name]])])
    )
    parallelRows.axisFields = axesFields.map((axis) => ({
      ...axis,
      name: dynamic.fieldMapping?.find((item) => item.field === axis.name)?.alias?.trim() || axis.name
    }))
    const { axes, series } = buildParallelData(fields.length ? parallelRows : mapped)
    return {
      parallel: {},
      parallelAxis: axes.map((axis, dim) => ({ ...axis, dim })),
      series: [{ type: 'parallel', data: series.map((item) => ({ name: item.name, value: item.values })) }]
    }
  }
  if (type === 'widgetcalendarheatmap') {
    const { range, min, max, data: values } = buildCalendarHeatmapData(mapped)
    return {
      tooltip: {},
      calendar: { range: range || String(new Date().getFullYear()) },
      visualMap: { min, max },
      series: [{ type: 'heatmap', coordinateSystem: 'calendar', data: values }]
    }
  }
  if (type === 'widgetthemeriver') {
    const river = buildThemeRiverData(mapped)
    return { tooltip: {}, singleAxis: { type: 'time' }, series: [{ type: 'themeRiver', data: river.data }] }
  }
  if (type === 'widgetpolarbar') {
    const { categories, values } = buildPolarBarData(mapped)
    return {
      tooltip: {},
      polar: {},
      angleAxis: { type: 'category', data: categories },
      radiusAxis: {},
      series: [{ type: 'bar', coordinateSystem: 'polar', data: values }]
    }
  }
  if (['widgetboxplot', 'widgetcandlestick', 'widgetwaterfall'].includes(type)) {
    const result =
      type === 'widgetboxplot'
        ? buildBoxplotData(mapped)
        : type === 'widgetcandlestick'
          ? buildCandlestickData(mapped)
          : toWaterfallSeries(buildWaterfallData(mapped, setup))
    const series =
      type === 'widgetboxplot'
        ? [
          { type: 'boxplot', data: result.boxes },
          { type: 'scatter', data: result.outliers }
        ]
        : type === 'widgetcandlestick'
          ? [{ type: 'candlestick', data: result.values }]
          : ['assist', 'positive', 'negative'].map((key) => ({
            type: 'bar',
            stack: 'total',
            data: result[key],
            itemStyle: key === 'assist' ? { color: 'transparent' } : {}
          }))
    return {
      tooltip: {},
      xAxis: { type: 'category', data: result.categories },
      yAxis: { type: 'value' },
      series
    }
  }
  if (!axisField && /^widget(barline|barcompare|linecompare|scatter|barstack|linestack)/.test(type)) {
    const keys =
      type === 'widgetbarlinechart'
        ? ['bar', 'line']
        : Object.keys(first).filter((k) => !['axis', 'name', 'xAxis'].includes(k))
    const series = keys.map((key, i) => ({
      type:
        type === 'widgetscatter'
          ? 'scatter'
          : type.startsWith('widgetline') ||
            (type.startsWith('widgetbarline') && (key === 'line' || (key !== 'bar' && i)))
            ? 'line'
            : 'bar',
      name: key,
      data: mapped.map((row) => row[key])
    }))
    return stackAxes(
      type,
      setup,
      series,
      mapped.map((row) => row.axis ?? row.name ?? row.xAxis)
    )
  }
  if (['widgettreemap', 'widgettree', 'widgetsunburst'].includes(type)) {
    return {
      tooltip: {},
      series: [
        {
          type: type.slice(6),
          data: mapped.map((row) => ({ ...row, name: row.name || row.axis, value: row.value ?? row.data }))
        }
      ]
    }
  }
  if (type === 'widgetheatmap') {
    const x = Array.from(new Set(mapped.map((row) => row.xAxis ?? row.x ?? row.axis)))
    const y = Array.from(new Set(mapped.map((row) => row.yAxis ?? row.y ?? row.yaxis)))
    const values = mapped.map((row) => [
      x.indexOf(row.xAxis ?? row.x ?? row.axis),
      y.indexOf(row.yAxis ?? row.y ?? row.yaxis),
      row.value ?? row.data ?? row.num ?? row.series
    ])
    return {
      tooltip: {},
      xAxis: { type: 'category', data: x },
      yAxis: { type: 'category', data: y },
      visualMap: { min: 0, max: Math.max(1, ...values.map((item) => Number(item[2]) || 0)) },
      series: [{ type: 'heatmap', data: values }]
    }
  }
  if (['widgetbarchart', 'widgetlinechart', 'widgetpiechart', 'widgetfunnel'].includes(type)) {
    const kind = type.slice(6).replace('chart', '')
    const axis = kind === 'line' || kind === 'bar'
    const config = {
      tooltip: { trigger: axis ? 'axis' : 'item', show: setup.isShowTooltip !== false },
      legend: { show: setup.isShowLegend !== false },
      series: [
        {
          type: kind,
          name: axis
            ? String(setup.legendName || '')
              .split('|')[0]
              .trim() || kind
            : undefined,
          data: mapped.map((row) => ({
            name: row.axis || row.name,
            value: row.data == null ? row.value : row.data
          }))
        }
      ]
    }
    if (axis) {
      config.xAxis = { type: 'category', data: mapped.map((row) => row.axis || row.name) }
      config.yAxis = { type: 'value' }
    }
    if (setup.customColor && setup.customColor.length) {
      config.color = setup.customColor.map((item) => item.color)
    }
    return config
  }
  return data
}
