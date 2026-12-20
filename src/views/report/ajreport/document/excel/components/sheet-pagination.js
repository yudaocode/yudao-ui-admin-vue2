import { getDrawings, getUsedSize, RESOURCE_CONDITIONAL_FORMATTING, RESOURCE_DRAWING } from './view-config'
const AJ_EXCEL_PAGE_SIZES = [50, 20, 100, 200, 500]
/** 分页的工作表：配置的工作表存在且未隐藏时用它，否则为第一个可见的工作表；都没有时为 null */
export const resolvePagedSheetId = (snapshot, config) => {
  var _a, _b, _c
  const sheets =
    (_a = snapshot === null || snapshot === void 0 ? void 0 : snapshot.sheets) !== null && _a !== void 0
      ? _a
      : {}
  const visible = (
    (_b = snapshot === null || snapshot === void 0 ? void 0 : snapshot.sheetOrder) !== null && _b !== void 0
      ? _b
      : []
  ).filter((id) => sheets[id] && !sheets[id].hidden)
  if ((config === null || config === void 0 ? void 0 : config.sheetId) && visible.includes(config.sheetId)) {
    return config.sheetId
  }
  return (_c = visible[0]) !== null && _c !== void 0 ? _c : null
}
/** 绘图项的锚点：sheetTransform、axisAlignSheetTransform 两份同时平移 */
const shiftDrawing = (drawing, delta) => {
  const copy = { ...drawing }
  for (const key of ['sheetTransform', 'axisAlignSheetTransform']) {
    const transform = drawing === null || drawing === void 0 ? void 0 : drawing[key]
    if (!transform) {
      continue
    }
    copy[key] = {
      ...transform,
      from: transform.from ? { ...transform.from, row: transform.from.row + delta } : transform.from,
      to: transform.to ? { ...transform.to, row: transform.to.row + delta } : transform.to
    }
  }
  return copy
}
/** 绘图项锚点所在的行 */
const drawingRow = (drawing) => {
  var _a, _b
  const from =
    (_b =
      (_a = drawing === null || drawing === void 0 ? void 0 : drawing.sheetTransform) !== null &&
      _a !== void 0
        ? _a
        : drawing === null || drawing === void 0
          ? void 0
          : drawing.axisAlignSheetTransform) === null || _b === void 0
      ? void 0
      : _b.from
  return from && Number.isFinite(Number(from.row)) ? Number(from.row) : null
}
/**
 * 只看格子本身的条件格式（Univer highlightCell 的子类型）：数值比较、文本、发生日期（timePeriod），每格只按自己的值判断，
 * 换了行号结果不变。其他子类型（formula、average、rank、uniqueValues、duplicateValues）要看别的格子或整个区间
 */
const CELL_LOCAL_SUBTYPES = ['number', 'text', 'timePeriod']
/** 区间类型，同 Univer RANGE_TYPE：普通、整行按行号映射；整列、全表不分行，原样保留 */
const RANGE_TYPE_NORMAL = 0
const RANGE_TYPE_ROW = 1
const RANGE_TYPE_COLUMN = 2
const RANGE_TYPE_ALL = 3
/** 区间不分行（整列、全表） */
const isWholeColumn = (range) =>
  (range === null || range === void 0 ? void 0 : range.rangeType) === RANGE_TYPE_COLUMN ||
  (range === null || range === void 0 ? void 0 : range.rangeType) === RANGE_TYPE_ALL
/** 规则能按行号映射：highlightCell 的只看格子本身的子类型，且每个区间都是认得的类型、行号是数字 */
const isCellLocalRule = (item) => {
  var _a
  return (
    ((_a = item === null || item === void 0 ? void 0 : item.rule) === null || _a === void 0
      ? void 0
      : _a.type) === 'highlightCell' &&
    CELL_LOCAL_SUBTYPES.includes(item.rule.subType) &&
    Array.isArray(item.ranges) &&
    item.ranges.length > 0 &&
    item.ranges.every(
      (range) =>
        isWholeColumn(range) ||
        ([undefined, RANGE_TYPE_NORMAL, RANGE_TYPE_ROW].includes(
          range === null || range === void 0 ? void 0 : range.rangeType
        ) &&
          Number.isInteger(range.startRow) &&
          Number.isInteger(range.endRow))
    )
  )
}
/**
 * 条件格式资源里某个工作表的规则
 *
 * @return all 为整个资源（{ 工作表编号: 规则[] }），index 为资源的下标，rules 为该工作表的规则（没有时为空数组）；
 *         没有条件格式资源时为 undefined，资源解析不了时为 null
 */
const readConditionalRules = (snapshot, sheetId) => {
  var _a, _b
  const index = ((_a = snapshot.resources) !== null && _a !== void 0 ? _a : []).findIndex(
    (item) => (item === null || item === void 0 ? void 0 : item.name) === RESOURCE_CONDITIONAL_FORMATTING
  )
  if (index < 0 || !((_b = snapshot.resources[index]) === null || _b === void 0 ? void 0 : _b.data)) {
    return undefined
  }
  try {
    const all = JSON.parse(snapshot.resources[index].data)
    if (!all || typeof all !== 'object') {
      return null
    }
    const rules = all[sheetId]
    if (rules == null) {
      return {
        all,
        index,
        rules: []
      }
    }
    return Array.isArray(rules) ? { all, index, rules } : null
  } catch {
    return null
  }
}
/**
 * 分页工作表的条件格式能否按行号映射到本页：没有规则，或规则都只看格子本身时为 true；
 * 有公式、要看整个区间的、不认得的规则，或资源解析不了时为 false，查看器回退到完整工作表并提示
 */
export const canPageConditionalFormats = (snapshot, sheetId) => {
  const conditional = readConditionalRules(snapshot, sheetId)
  if (conditional === undefined) {
    return true
  }
  return !!conditional && conditional.rules.every(isCellLocalRule)
}
const RESOURCE_FILTER = 'SHEET_FILTER_PLUGIN' // 筛选资源的名称，同 Univer 筛选插件
/** 工作表有生效的筛选：有筛选条件或已筛掉的行；资源解析不了时也按有处理（宁可不分页） */
const hasActiveFilter = (snapshot, sheetId) => {
  var _a, _b, _c, _d
  const resource = ((_a = snapshot.resources) !== null && _a !== void 0 ? _a : []).find(
    (item) => (item === null || item === void 0 ? void 0 : item.name) === RESOURCE_FILTER
  )
  if (!(resource === null || resource === void 0 ? void 0 : resource.data)) {
    return false
  }
  try {
    const filter = (_b = JSON.parse(resource.data)) === null || _b === void 0 ? void 0 : _b[sheetId]
    return (
      !!filter &&
      (((_c = filter.filterColumns) === null || _c === void 0 ? void 0 : _c.length) > 0 ||
        ((_d = filter.cachedFilteredOut) === null || _d === void 0 ? void 0 : _d.length) > 0)
    )
  } catch {
    return true
  }
}
/**
 * 分页工作表不能分页的原因：有生效的筛选、或有不能按页映射的条件格式；能分页时为 null。
 * 只看这一张表，与页码无关，查看器据此显示完整工作表并提示
 */
export const getPagingFallbackReason = (snapshot, sheetId) => {
  if (hasActiveFilter(snapshot, sheetId)) {
    return '启用了筛选（筛选结果按整张表的行号记录），分页后会错位'
  }
  if (!canPageConditionalFormats(snapshot, sheetId)) {
    return '含公式、数据条、色阶等要按整个区间计算的条件格式，分页后可能标错'
  }
  if (hasCarriedAnchorConflict(snapshot, sheetId)) {
    return '有条件格式只覆盖合并单元格的下方格、不含左上格，分页后续页上合并的值会被标错'
  }
  return null
}
/** 区间是否包含某一列第 rowFrom ~ rowTo 行中的任一格：整列、全表、整行按各自的维度判断 */
const rangeHits = (range, rowFrom, rowTo, column) => {
  if ((range === null || range === void 0 ? void 0 : range.rangeType) === RANGE_TYPE_ALL) {
    return true
  }
  const inRows =
    (range === null || range === void 0 ? void 0 : range.rangeType) === RANGE_TYPE_COLUMN ||
    (rowTo >= range.startRow && rowFrom <= range.endRow)
  const inColumns =
    (range === null || range === void 0 ? void 0 : range.rangeType) === RANGE_TYPE_ROW ||
    (column >= range.startColumn && column <= range.endColumn)
  return inRows && inColumns
}
/** 区间是否包含某一格 */
const rangeCovers = (range, row, column) => rangeHits(range, row, row, column)
/**
 * 跨页合并的左上格带到续页时会不会被标错：合并里左上格以下的任一行都可能成为某页的首行（随每页行数变化），
 * 带过去的值落在那一格上；有规则命中这些格却不命中左上格时，带过去的值会被染上不属于它的颜色。
 * 与页码、每页行数无关，规则须已通过 canPageConditionalFormats
 */
const hasCarriedAnchorConflict = (snapshot, sheetId) => {
  var _a, _b, _c, _d
  const rules =
    (_b = (_a = readConditionalRules(snapshot, sheetId)) === null || _a === void 0 ? void 0 : _a.rules) !==
      null && _b !== void 0
      ? _b
      : []
  if (rules.length === 0) {
    return false
  }
  const sheet = (_c = snapshot.sheets) === null || _c === void 0 ? void 0 : _c[sheetId]
  return (
    (_d = sheet === null || sheet === void 0 ? void 0 : sheet.mergeData) !== null && _d !== void 0 ? _d : []
  ).some(({ startRow, endRow, startColumn }) => {
    var _a, _b
    // 只有左上格有内容才会被带到续页
    if (
      !(endRow > startRow) ||
      !((_b = (_a = sheet.cellData) === null || _a === void 0 ? void 0 : _a[startRow]) === null ||
      _b === void 0
        ? void 0
        : _b[startColumn])
    ) {
      return false
    }
    return rules.some(
      (item) =>
        !item.ranges.some((range) => rangeCovers(range, startRow, startColumn)) &&
        item.ranges.some((range) => rangeHits(range, startRow + 1, endRow, startColumn))
    )
  })
}
/** 区间映射到本页：整列、全表的原样保留；其他的取落在本页的行，本页行号连续的合成一个区间 */
const mapRange = (range, mapping) => {
  if (isWholeColumn(range)) {
    return [range]
  }
  const { startRow, endRow } = range
  const result = []
  let run = null
  // mapping 按本页行号从小到大
  for (const [source, target] of mapping) {
    if (source < startRow || source > endRow) {
      continue
    }
    if (run && target === run.endRow + 1) {
      run.endRow = target
    } else {
      run = { ...range, startRow: target, endRow: target }
      result.push(run)
    }
  }
  return result
}
/**
 * 切出第 page 页
 *
 * @param snapshot 预览快照（不修改）
 * @param config 展示分页设置，enabled 为 true
 * @param page 页码，从 1 起；超出范围时收回到首页或末页
 * @param pageSize 每页行数；为空时用设置里的
 * @return 当前页；没有可分页的工作表，或它不能分页（见 getPagingFallbackReason）时为 null（查看器按不分页显示）
 */
export const paginateSnapshot = (snapshot, config, page, pageSize) => {
  var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m
  const sheetId = resolvePagedSheetId(snapshot, config)
  if (!sheetId || getPagingFallbackReason(snapshot, sheetId)) {
    return null
  }
  const sheet = snapshot.sheets[sheetId]
  const drawingResource = getDrawings(snapshot)
  const size = pageSize || config.pageSize || AJ_EXCEL_PAGE_SIZES[0]
  // 1. 表头、表体的行：表体到最后一行有内容为止，去掉隐藏行
  const used = getUsedSize(sheet, (_a = drawingResource[sheetId]) !== null && _a !== void 0 ? _a : [])
  const lastRow = used ? used.rowCount - 1 : -1
  const headerRows = Math.min(
    Math.max(Math.floor((_b = config.headerRows) !== null && _b !== void 0 ? _b : 1), 0),
    lastRow + 1
  )
  const rowData = (_c = sheet.rowData) !== null && _c !== void 0 ? _c : {}
  const bodyRows = []
  for (let row = headerRows; row <= lastRow; row++) {
    if (!((_d = rowData[row]) === null || _d === void 0 ? void 0 : _d.hd)) {
      bodyRows.push(row)
    }
  }
  const pageCount = Math.max(1, Math.ceil(bodyRows.length / size))
  const current = Math.min(Math.max(Math.floor(page) || 1, 1), pageCount)
  const pageRows = bodyRows.slice((current - 1) * size, current * size)
  // 原行号 → 本页行号：表头不变，表体接在表头之后
  const mapping = new Map()
  for (let row = 0; row < headerRows; row++) mapping.set(row, row)
  pageRows.forEach((row, index) => mapping.set(row, headerRows + index))
  // 2. 单元格、行高
  const cellData = {}
  const nextRowData = {}
  for (const [row, target] of mapping) {
    if ((_e = sheet.cellData) === null || _e === void 0 ? void 0 : _e[row]) {
      cellData[target] = sheet.cellData[row]
    }
    if (rowData[row]) {
      nextRowData[target] = rowData[row]
    }
  }
  // 3. 合并：表头内的保留；跨表头、表体的只留表头部分；表体内的裁到本页，左上格不在本页时把内容带到本页的第一格
  const mergeData = []
  // 带到续页的左上格：原位置 → 本页位置，条件格式据此补映射
  const carriedAnchors = []
  for (const merge of (_f = sheet.mergeData) !== null && _f !== void 0 ? _f : []) {
    const { startRow, endRow, startColumn, endColumn } = merge
    if (endRow < headerRows) {
      mergeData.push(merge)
      continue
    }
    if (startRow < headerRows) {
      if (headerRows - 1 > startRow || endColumn > startColumn) {
        mergeData.push({ ...merge, endRow: headerRows - 1 })
      }
      continue
    }
    const rows = pageRows.filter((row) => row >= startRow && row <= endRow)
    if (rows.length === 0) {
      continue
    }
    const top = mapping.get(rows[0])
    const bottom = mapping.get(rows[rows.length - 1])
    if (rows[0] !== startRow) {
      const anchor =
        (_h = (_g = sheet.cellData) === null || _g === void 0 ? void 0 : _g[startRow]) === null ||
        _h === void 0
          ? void 0
          : _h[startColumn]
      if (anchor) {
        cellData[top] = { ...cellData[top], [startColumn]: anchor }
        carriedAnchors.push({ row: startRow, column: startColumn, target: top })
      }
    }
    if (bottom > top || endColumn > startColumn) {
      mergeData.push({ ...merge, startRow: top, endRow: bottom })
    }
  }
  // 4. 图片、图表：锚点在表头的保留，在表体的只出现在锚点所在的页
  let resources = snapshot.resources
  const drawingIndex = ((_j = snapshot.resources) !== null && _j !== void 0 ? _j : []).findIndex(
    (item) => (item === null || item === void 0 ? void 0 : item.name) === RESOURCE_DRAWING
  )
  if (drawingIndex >= 0) {
    try {
      const all = (_k = JSON.parse(snapshot.resources[drawingIndex].data)) !== null && _k !== void 0 ? _k : {}
      const own = all[sheetId]
      if (own === null || own === void 0 ? void 0 : own.data) {
        const data = {}
        for (const [id, drawing] of Object.entries(own.data)) {
          const row = drawingRow(drawing)
          if (row == null || row < headerRows) {
            data[id] = drawing
          } else if (mapping.has(row)) {
            data[id] = shiftDrawing(drawing, mapping.get(row) - row)
          }
        }
        const order = ((_l = own.order) !== null && _l !== void 0 ? _l : []).filter((id) => data[id])
        resources = [...snapshot.resources]
        resources[drawingIndex] = {
          ...snapshot.resources[drawingIndex],
          data: JSON.stringify({ ...all, [sheetId]: { ...own, data, order }})
        }
      }
    } catch {
      // 绘图资源解析失败时原样保留，由运行时处理
    }
  }
  // 5. 条件格式：本表的规则（都只看格子本身，开头已检查）按行号映射到本页，不在本页的去掉；其他工作表的不变。
  //    命中原左上格的规则，在带到续页的那一格上同样生效（规则只看格子本身，换位置结果不变）
  const conditional = readConditionalRules(snapshot, sheetId)
  if (conditional && conditional.rules.length > 0) {
    const rules = conditional.rules
      .map((item) => ({
        ...item,
        ranges: [
          ...item.ranges.flatMap((range) => mapRange(range, mapping)),
          ...carriedAnchors
            .filter((anchor) => item.ranges.some((range) => rangeCovers(range, anchor.row, anchor.column)))
            .map((anchor) => ({
              startRow: anchor.target,
              endRow: anchor.target,
              startColumn: anchor.column,
              endColumn: anchor.column,
              rangeType: RANGE_TYPE_NORMAL
            }))
        ]
      }))
      .filter((item) => item.ranges.length > 0)
    resources = [...resources]
    resources[conditional.index] = {
      ...resources[conditional.index],
      data: JSON.stringify({ ...conditional.all, [sheetId]: rules })
    }
  }
  // 6. 组装：分页的工作表放到标签最前（Univer 总是显示最前的可见工作表）；行数留几行空白，同不分页时的观感
  const pagedSheet = {
    ...sheet,
    cellData,
    rowData: nextRowData,
    mergeData,
    rowCount: headerRows + pageRows.length + 5
  }
  const order = ((_m = snapshot.sheetOrder) !== null && _m !== void 0 ? _m : []).filter(
    (id) => id !== sheetId
  )
  return {
    snapshot: {
      ...snapshot,
      sheetOrder: [sheetId, ...order],
      sheets: { ...snapshot.sheets, [sheetId]: pagedSheet },
      resources
    },
    sheetId,
    sheetName: sheet.name || sheetId,
    total: bodyRows.length,
    page: current,
    pageSize: size
  }
}
