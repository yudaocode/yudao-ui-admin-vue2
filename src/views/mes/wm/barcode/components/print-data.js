import { DICT_TYPE, getDictLabel } from '@/utils/dict'
import { parseTime } from '@/utils/ruoyi'

/** 只向模板提供允许打印的条码字段 */
export function buildBarcodePrintData(row, printTime = new Date()) {
  return {
    bizCode: row.bizCode || '',
    bizName: row.bizName || '',
    bizTypeName: getDictLabel(DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE, row.bizType),
    content: row.content || '',
    formatName: getDictLabel(DICT_TYPE.MES_WM_BARCODE_FORMAT, row.format),
    printTime: parseTime(printTime)
  }
}
