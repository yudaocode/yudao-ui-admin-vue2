import { collectPrintSampleFields } from './print-sample'
export const PRINT_DATA_SET_ROWS_FIELD = '_rows' // 单份时数据集全部行所在的字段：表格绑定它，表格列绑定行内字段
export const PRINT_DATA_SET_MODES = [
  { label: '单份：首行字段，表格为全部行', value: 'single' },
  { label: '批量：每行一份', value: 'batch' }
]
const isPlainObject = (value) => Object.prototype.toString.call(value) === '[object Object]'
/**
 * 按打印方式组装数据
 *
 * @return 没有数据行时返回 undefined，调用方提示空结果、不渲染
 */
export const buildPrintDataSetData = (rows, mode) => {
  const list = (rows || []).filter(isPlainObject)
  if (!list.length) {
    return undefined
  }
  if (mode === 'batch') {
    return list.map((row) => ({ ...row }))
  }
  return { ...list[0], [PRINT_DATA_SET_ROWS_FIELD]: list }
}
/**
 * 数据集的可绑定字段：数据集结果样例的字段名，加上试查结果前几行的字段（嵌套对象按 a.b、数组为表格，同样例）；
 * 另列出 PRINT_DATA_SET_ROWS_FIELD 表格，列为同一批字段
 */
export const collectPrintDataSetFields = (sampleFields, rows) => {
  // 无原型对象：constructor、__proto__ 这类字段名按普通键收集
  const record = Object.create(null)
  for (const name of sampleFields || []) record[name] = ''
  for (const row of (rows || []).filter(isPlainObject).slice(0, 20)) {
    for (const [key, value] of Object.entries(row)) {
      if (record[key] === undefined || record[key] === '') {
        record[key] = value
      }
    }
  }
  const flat = { ...record }
  return collectPrintSampleFields({ ...flat, [PRINT_DATA_SET_ROWS_FIELD]: [flat] })
}
