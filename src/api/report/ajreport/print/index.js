import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'
import request from '@/utils/request'

/** 打印模板 */
/** 保存打印模板设计请求 */
/** 复制打印模板请求 */
/** 打印模板取数请求 */
// 查询打印模板分页：与大屏、文档共用列表的查询条件、返回字段；备注在 description
export const getPrintPage = async(params) => {
  return await request({ method: 'get', url: '/report/aj/print/page', params })
}

// 查询打印模板详情
export const getPrint = async(id) => {
  return await request({
    method: 'get',
    url: '/report/aj/print/get',
    params: {
      id
    }
  })
}

// 按编码查询打印模板：signal 中止时静默取消，不弹错误
export const getPrintByCode = async(code, signal) => {
  return await request({
    method: 'get',
    url: '/report/aj/print/get-by-code',
    params: {
      code
    },
    signal,
    silentCancel: true
  })
}

// 新增打印模板
export const createPrint = async(data) => {
  return await request({ method: 'post', url: '/report/aj/print/create', data })
}

// 修改打印模板：只改名称、备注，必须带 version
export const updatePrint = async(data) => {
  return await request({ method: 'put', url: '/report/aj/print/update', data })
}

// 保存打印模板设计：返回新的版本号
export const designPrint = async(data) => {
  return await request({ method: 'put', url: '/report/aj/print/design', data })
}

// 删除打印模板
export const deletePrint = async(id) => {
  return await request({
    method: 'delete',
    url: '/report/aj/print/delete',
    params: {
      id
    }
  })
}

// 复制打印模板
export const copyPrint = async(data) => {
  return await request({ method: 'post', url: '/report/aj/print/copy', data })
}

// 获得模板关联的数据集：未关联或数据集已删除时为空
export const getPrintDataSet = async(id) => {
  return await request({
    method: 'get',
    url: '/report/aj/print/get-data-set',
    params: {
      id
    }
  })
}

// 按模板关联的数据集取数
export const getPrintData = async(data) => {
  return await request({
    method: 'post',
    url: '/report/aj/print/data',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

export const PrintApi = {
  getPrintPage,
  getPrint,
  getPrintByCode,
  createPrint,
  updatePrint,
  designPrint,
  deletePrint,
  copyPrint,
  getPrintDataSet,
  getPrintData
}
