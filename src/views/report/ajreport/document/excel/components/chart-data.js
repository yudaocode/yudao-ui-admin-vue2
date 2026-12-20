import { rangeText } from './excel-chart'
const isEmpty = (value) => value === undefined || value === null || value === ''
/** 单元格的文字：有值取值，富文本取文档的文字（去掉结尾的段落符） */
const cellText = (cell) => {
  var _a, _b
  if (!cell) {
    return undefined
  }
  if (!isEmpty(cell.v)) {
    return cell.v
  }
  const stream =
    (_b = (_a = cell.p) === null || _a === void 0 ? void 0 : _a.body) === null || _b === void 0
      ? void 0
      : _b.dataStream
  return typeof stream === 'string' ? stream.replace(/\r?\n$/, '').replace(/\r/g, '\n') : cell.v
}
/** 字母转列号：A → 0 */
const columnIndex = (letters) =>
  letters.split('').reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0) - 1
const MAX_ROWS = 1048576 // xlsx 的最大行数、列数（1,048,576 行、16,384 列 XFD）
const MAX_COLUMNS = 16384
/** 解析 'Sheet 1'!$A$2:$A$9、Sheet1!B2、B2:C9（只认一块区域）；解析不了、超出 xlsx 的行列范围时返回 null */
const parseRangeRef = (ref) => {
  var _a, _b
  const matched = String(ref !== null && ref !== void 0 ? ref : '')
    .trim()
    .match(/^(?:(?:'((?:[^']|'')+)'|([^'!]+))!)?\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/i)
  if (!matched) {
    return null
  }
  const sheetName = matched[1] !== undefined ? matched[1].replace(/''/g, "'") : matched[2]
  const rows = [
    Number(matched[4]) - 1,
    Number((_a = matched[6]) !== null && _a !== void 0 ? _a : matched[4]) - 1
  ]
  const columns = [
    columnIndex(matched[3].toUpperCase()),
    columnIndex(((_b = matched[5]) !== null && _b !== void 0 ? _b : matched[3]).toUpperCase())
  ]
  if (rows.some((n) => n < 0 || n >= MAX_ROWS) || columns.some((n) => n < 0 || n >= MAX_COLUMNS)) {
    return null
  }
  return {
    sheetName,
    range: {
      row: [Math.min(rows[0], rows[1]), Math.max(rows[0], rows[1])],
      column: [Math.min(columns[0], columns[1]), Math.max(columns[0], columns[1])]
    }
  }
}
/** 按名称找工作表（不区分大小写，同 Excel）；同名时取第一个 */
const findSheet = (snapshot, name) => {
  var _a, _b, _c, _d
  const lower = name.toLowerCase()
  for (const sheetId of (_a = snapshot.sheetOrder) !== null && _a !== void 0
    ? _a
    : Object.keys((_b = snapshot.sheets) !== null && _b !== void 0 ? _b : {})) {
    const sheet = (_c = snapshot.sheets) === null || _c === void 0 ? void 0 : _c[sheetId]
    if (sheet && String((_d = sheet.name) !== null && _d !== void 0 ? _d : '').toLowerCase() === lower) {
      return sheet
    }
  }
  return null
}
/** 区域是一行或一列 */
const isLine = (range) => range.row[0] === range.row[1] || range.column[0] === range.column[1]
/**
 * 按引用读一行或一列单元格的文字（同 cellText），按行（一列时）或列（一行时）的顺序；
 * 截到工作表的行数、列数（rowCount、columnCount），同后端 AjExcelChartUtil 按工作表的有效范围截取
 *
 * @return 各格的值；引用解析不了、工作表不存在、不是一行或一列时返回原因
 */
const readLine = (snapshot, ref) => {
  var _a, _b
  const parsed = parseRangeRef(ref)
  if (!parsed || parsed.sheetName === undefined) {
    return `引用 ${ref || '（空）'} 不是带工作表名的单元格区域`
  }
  const sheet = findSheet(snapshot, parsed.sheetName)
  if (!sheet) {
    return `引用的工作表「${parsed.sheetName}」不存在`
  }
  const { row, column } = parsed.range
  if (!isLine(parsed.range)) {
    return `引用 ${ref} 不是一行或一列`
  }
  const limit = (count, last) => (Number(count) > 0 ? Math.min(last, Number(count) - 1) : last)
  const cells = (_a = sheet.cellData) !== null && _a !== void 0 ? _a : {}
  const values = []
  for (let r = row[0]; r <= limit(sheet.rowCount, row[1]); r++) {
    for (let c = column[0]; c <= limit(sheet.columnCount, column[1]); c++) {
      values.push(cellText((_b = cells[r]) === null || _b === void 0 ? void 0 : _b[c]))
    }
  }
  return values
}
/** 显式系列是否结构完整：有分类引用、至少一个系列，每个系列有数值引用 */
const isSeriesRefs = (refs) =>
  !!refs &&
  typeof refs === 'object' &&
  typeof refs.categoryRef === 'string' &&
  Array.isArray(refs.series) &&
  refs.series.length > 0 &&
  refs.series.every((item) => item && typeof item.valueRef === 'string')
/**
 * 按显式系列的引用从快照的单元格合成 chartData（文件注释的 1.3）：第 0 行为 [空, 各系列名]，之后每行为 [分类, 各系列的值]，
 * 行数取分类与各系列中最长的，短的补空，末尾分类、各值都为空的行去掉（中间的空位保留：引用超出工作表行列数的部分都是空的，
 * 前端按 rowCount、后端按有效范围截取后结果相同）；系列名取 nameRef 的单元格，没有时用字面的 name，都没有时为「系列N」（同 Excel）。
 * 设计器保存前、浏览器导入与导出共用，同后端 AjExcelChartUtil 预览时按改写后的引用重取的口径
 *
 * @return chartData；引用解析不了、工作表不存在时返回原因
 */
export const readSeriesChartData = (snapshot, refs) => {
  if (!isSeriesRefs(refs)) {
    return '显式系列不完整'
  }
  const point = (value) => ({ v: value, m: isEmpty(value) ? '' : String(value) })
  const category = readLine(snapshot, refs.categoryRef)
  if (typeof category === 'string') {
    return category
  }
  const names = []
  const values = []
  for (let i = 0; i < refs.series.length; i++) {
    const item = refs.series[i]
    const line = readLine(snapshot, item.valueRef)
    if (typeof line === 'string') {
      return line
    }
    values.push(line)
    if (item.nameRef) {
      const name = readLine(snapshot, item.nameRef)
      if (typeof name === 'string') {
        return name
      }
      names.push(name[0])
    } else {
      names.push(isEmpty(item.name) ? `系列${i + 1}` : item.name)
    }
  }
  let rows = Math.max(category.length, ...values.map((line) => line.length))
  while (rows > 0 && [category, ...values].every((line) => isEmpty(line[rows - 1]))) rows--
  const chartData = [[point(''), ...names.map(point)]]
  for (let k = 0; k < rows; k++) {
    chartData.push([point(category[k]), ...values.map((line) => point(line[k]))])
  }
  return chartData
}
export function findMergedLayoutCell(snapshot) {
  var _a, _b, _c, _d, _e, _f, _g, _h
  for (const sheetId of (_a = snapshot.sheetOrder) !== null && _a !== void 0 ? _a : []) {
    const sheet = (_b = snapshot.sheets) === null || _b === void 0 ? void 0 : _b[sheetId]
    for (const merge of (_c = sheet === null || sheet === void 0 ? void 0 : sheet.mergeData) !== null &&
    _c !== void 0
      ? _c
      : []) {
      // 只看有内容的行、列，整行整列的合并也不会逐格空转
      for (const r of Object.keys((_d = sheet.cellData) !== null && _d !== void 0 ? _d : {})) {
        if (Number(r) < merge.startRow || Number(r) > merge.endRow) {
          continue
        }
        for (const c of Object.keys((_e = sheet.cellData[r]) !== null && _e !== void 0 ? _e : {})) {
          if (Number(c) < merge.startColumn || Number(c) > merge.endColumn) {
            continue
          }
          const cell = sheet.cellData[r][c]
          if (!cell || !String((_f = cell.v) !== null && _f !== void 0 ? _f : '').includes('#{')) {
            continue
          }
          if (
            ((_g = cell.custom) === null || _g === void 0 ? void 0 : _g.expand) === 'h' ||
            String((_h = cell.custom) === null || _h === void 0 ? void 0 : _h.group) === '1'
          ) {
            return `工作表「${sheet.name}」的 ${rangeText({
              row: [Number(r), Number(r)],
              column: [Number(c), Number(c)]
            })}`
          }
        }
      }
    }
  }
  return undefined
}
