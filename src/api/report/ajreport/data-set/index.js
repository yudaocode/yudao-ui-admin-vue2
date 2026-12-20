import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'
import request from '@/utils/request'

/** 数据集参数 */
/** 数据集数据转换 */
/** 数据集字段（同积木 jimu_report_db_field 的 search_* 列：可设为查询条件） */
/** 数据集 VO（详情含参数、转换和字段） */
/** 数据集分页查询条件 */
/** 数据集精简信息（仅开启项） */
/** 按编码获取数据集（设计器用，最少披露） */
/** 测试预览请求 */
/** 测试预览结果 */
/** 校验参数请求：整行参数提交（同源），作为 JS 校验规则 verification(data) 的入参 */
/** 复制数据集请求 */
/** 导入数据集结果 */
// 查询数据集分页
export const getDataSetPage = async(params) => {
  return await request({ method: 'get', url: '/report/aj/data-set/page', params })
}

// 查询数据集详情（连同参数、转换）
export const getDataSet = async(id) => {
  return await request({ method: 'get', url: '/report/aj/data-set/get?id=' + id })
}

// 新增数据集，返回 id
export const createDataSet = async(data) => {
  return await request({ method: 'post', url: '/report/aj/data-set/create', data })
}

// 修改数据集
export const updateDataSet = async(data) => {
  return await request({ method: 'put', url: '/report/aj/data-set/update', data })
}

// 删除数据集
export const deleteDataSet = async(id) => {
  return await request({ method: 'delete', url: '/report/aj/data-set/delete?id=' + id })
}

// 批量删除数据集
export const deleteDataSetList = async(ids) => {
  return await request({
    method: 'delete',
    url: '/report/aj/data-set/delete-list',
    params: {
      ids: ids.join(',')
    }
  })
}

// 复制数据集
export const copyDataSet = async(data) => {
  return await request({ method: 'post', url: '/report/aj/data-set/copy', data })
}

// 测试预览：list 为取数结果行，total 只有分页取数时有值，否则为 0
export const testDataSet = async(data) => {
  return await request({
    method: 'post',
    url: '/report/aj/data-set/test',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

// 校验参数的 JS 规则；通过时返回校验结果（真值或替换后的文本），不通过时返回空
export const verifyDataSetParam = async(data) => {
  return await request({ method: 'post', url: '/report/aj/data-set/verify-param', data })
}

// 获得数据集精简列表（仅开启项）
export const getSimpleDataSetList = async() => {
  return await request({ method: 'get', url: '/report/aj/data-set/simple-list' })
}

// 按编码获取数据集（设计器用）
export const getDataSetByCode = async(setCode) => {
  return await request({
    method: 'get',
    url: '/report/aj/data-set/get-by-code',
    params: {
      setCode
    }
  })
}

// 导出数据集定义（JSON，同大屏 ZIP 里的 dataset.json），返回 Blob
export const exportDataSet = async(ids) => {
  return await request({
    method: 'get',
    responseType: 'blob',
    url: '/report/aj/data-set/export',
    params: {
      ids: ids.join(',')
    }
  })
}

// 导入数据集定义（JSON），表单字段 file；编码已存在的跳过
export const importDataSet = async(file) => {
  const data = new FormData()
  data.append('file', file)
  return await request({
    method: 'post',
    headers: { 'Content-Type': 'multipart/form-data' },
    url: '/report/aj/data-set/import',
    data
  })
}

export const DataSetApi = {
  getDataSetPage,
  getDataSet,
  createDataSet,
  updateDataSet,
  deleteDataSet,
  deleteDataSetList,
  copyDataSet,
  testDataSet,
  verifyDataSetParam,
  getSimpleDataSetList,
  getDataSetByCode,
  exportDataSet,
  importDataSet
}
