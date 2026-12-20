export const VIEW_CONFIG_KEY = 'ajViewConfig' // 查看设置在快照 custom 里的键，同后端 AjUniverSnapshotUtil#KEY_CUSTOM_VIEW_CONFIG
export const RESOURCE_DRAWING = 'SHEET_DRAWING_PLUGIN' // 绘图资源的名称，同后端 AjUniverSnapshotUtil#RESOURCE_DRAWING
/** 解析报表内容（Univer 工作簿快照的 JSON 字符串）；为空、不是对象时返回 null */
export const parseSnapshot = (content) => {
  if (!content) {
    return null
  }
  const value = JSON.parse(content)
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('报表内容不是 Univer 工作簿快照')
  }
  return value
}
/** 快照里的查看设置；没有时返回 undefined */
export const getViewConfig = (snapshot) => {
  var _a
  const config =
    (_a = snapshot === null || snapshot === void 0 ? void 0 : snapshot.custom) === null || _a === void 0
      ? void 0
      : _a[VIEW_CONFIG_KEY]
  return config && typeof config === 'object' ? config : undefined
}
/** 把查看设置写进快照；没有设置项时去掉该键，同没有设置过的报表 */
export const setViewConfig = (snapshot, config) => {
  var _a
  snapshot.custom = (_a = snapshot.custom) !== null && _a !== void 0 ? _a : {}
  if (config && Object.keys(config).length > 0) {
    snapshot.custom[VIEW_CONFIG_KEY] = config
  } else {
    delete snapshot.custom[VIEW_CONFIG_KEY]
  }
}
export const RESOURCE_CONDITIONAL_FORMATTING = 'SHEET_CONDITIONAL_FORMATTING_PLUGIN' // 条件格式插件在快照 resources 里的名称：{ 工作表编号: 规则[] }，规则的 ranges 是行列号
/**
 * 快照里的工作表（按 sheetOrder），查看设置的展示分页选择用（上游跟进 AF.23）。
 * 含已隐藏的工作表，hidden 标记出来，由使用方决定是否列出（展示分页只在可见的工作表里选，见 sheetPagination#resolvePagedSheetId）
 */
export const listSheets = (snapshot) => {
  var _a
  return (
    (_a = snapshot === null || snapshot === void 0 ? void 0 : snapshot.sheetOrder) !== null && _a !== void 0
      ? _a
      : []
  )
    .filter((id) => {
      var _a
      return (_a = snapshot === null || snapshot === void 0 ? void 0 : snapshot.sheets) === null ||
        _a === void 0
        ? void 0
        : _a[id]
    })
    .map((id) => ({
      id,
      name: snapshot.sheets[id].name || id,
      // Univer 的 hidden 是 BooleanNumber（0、1），旧快照可能是布尔值
      hidden: !!snapshot.sheets[id].hidden
    }))
}
/** 快照里各工作表的绘图项（图片、图表）：{ 工作表编号: 绘图项[] } */
export const getDrawings = (snapshot) => {
  var _a, _b
  const resource = ((_a = snapshot.resources) !== null && _a !== void 0 ? _a : []).find(
    (item) => (item === null || item === void 0 ? void 0 : item.name) === RESOURCE_DRAWING
  )
  if (!(resource === null || resource === void 0 ? void 0 : resource.data)) {
    return {}
  }
  try {
    const drawings = (_b = JSON.parse(resource.data)) !== null && _b !== void 0 ? _b : {}
    return Object.fromEntries(
      Object.entries(drawings).map(([sheetId, value]) => {
        var _a
        return [
          sheetId,
          Object.values(
            (_a = value === null || value === void 0 ? void 0 : value.data) !== null && _a !== void 0
              ? _a
              : {}
          )
        ]
      })
    )
  } catch {
    return {}
  }
}
/**
 * 工作表有内容的行数、列数（上游跟进 UP-F04）：单元格（含只有样式的空白单元格）、合并、图片与图表占到的最大行列；
 * 都没有时返回 null，查看器不改工作表大小
 */
export const getUsedSize = (sheet, drawings) => {
  var _a, _b, _c, _d
  let maxRow = -1
  let maxColumn = -1
  const mark = (row, column) => {
    const r = Number(row)
    const c = Number(column)
    if (Number.isFinite(r) && r > maxRow) {
      maxRow = r
    }
    if (Number.isFinite(c) && c > maxColumn) {
      maxColumn = c
    }
  }
  for (const [row, cells] of Object.entries(
    (_a = sheet === null || sheet === void 0 ? void 0 : sheet.cellData) !== null && _a !== void 0 ? _a : {}
  )) {
    for (const [column, cell] of Object.entries(cells !== null && cells !== void 0 ? cells : {})) {
      if (cell && Object.keys(cell).length > 0) {
        mark(row, column)
      }
    }
  }
  for (const merge of (_b = sheet === null || sheet === void 0 ? void 0 : sheet.mergeData) !== null &&
  _b !== void 0
    ? _b
    : []) {
    mark(
      merge === null || merge === void 0 ? void 0 : merge.endRow,
      merge === null || merge === void 0 ? void 0 : merge.endColumn
    )
  }
  for (const drawing of drawings) {
    // 终点锚点：所在的格；格内偏移为 0 时刚好到上一格为止
    const to =
      (_d =
        (_c = drawing === null || drawing === void 0 ? void 0 : drawing.sheetTransform) !== null &&
        _c !== void 0
          ? _c
          : drawing === null || drawing === void 0
            ? void 0
            : drawing.axisAlignSheetTransform) === null || _d === void 0
        ? void 0
        : _d.to
    if (!to) {
      continue
    }
    mark(
      Number(to.rowOffset) > 0 ? to.row : to.row - 1,
      Number(to.columnOffset) > 0 ? to.column : to.column - 1
    )
  }
  return maxRow < 0 || maxColumn < 0 ? null : { rowCount: maxRow + 1, columnCount: maxColumn + 1 }
}
/**
 * 收起空白（查看设置 hideBlank）：把每个工作表的行列数收到有内容的范围，只影响查看，导出仍是完整工作簿。
 * 在副本上改，返回新的快照
 */
export const trimBlank = (snapshot) => {
  var _a, _b
  const result = JSON.parse(JSON.stringify(snapshot))
  const drawings = getDrawings(result)
  for (const [sheetId, sheet] of Object.entries((_a = result.sheets) !== null && _a !== void 0 ? _a : {})) {
    const size = getUsedSize(sheet, (_b = drawings[sheetId]) !== null && _b !== void 0 ? _b : [])
    if (size) {
      Object.assign(sheet, size)
    }
  }
  return result
}
