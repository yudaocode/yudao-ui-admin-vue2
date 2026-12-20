import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'
import request from '@/utils/request'

/** 大屏组件的值：内容由设计器决定，后端按 JSON 原样存取 */
/** 大屏组件 */
/** 大屏属性 */
/** 大屏设计内容：保存请求的 content、详情的 content 都是它的 JSON 串，后端原样存取 */
/** 大屏设计详情（读设计、后台预览、匿名分享共用） */
/** 保存大屏设计请求 */
/** 组件取数请求 */
/** 取数结果：每行是字段名到值的映射 */
/** 表格分页取数结果 */
// 查询大屏分页
export const getDashboardPage = async(params) => {
  return await request({ method: 'get', url: '/report/aj/dashboard/page', params })
}

// 查询大屏详情：基本信息、可见范围，不含设计内容
export const getDashboard = async(id) => {
  return await request({
    method: 'get',
    url: '/report/aj/dashboard/get',
    params: {
      id
    }
  })
}

// 新增大屏
export const createDashboard = async(data) => {
  return await request({ method: 'post', url: '/report/aj/dashboard/create', data })
}

// 修改大屏：必须带 version
export const updateDashboard = async(data) => {
  return await request({ method: 'put', url: '/report/aj/dashboard/update', data })
}

// 删除大屏，同时撤销分享
export const deleteDashboard = async(id) => {
  return await request({ method: 'delete', url: '/report/aj/dashboard/delete?id=' + id })
}

// 复制大屏：分享不复制
export const copyDashboard = async(data) => {
  return await request({ method: 'post', url: '/report/aj/dashboard/copy', data })
}

// 查询大屏设计内容
export const getDashboardDesign = async(reportCode) => {
  return await request({
    method: 'get',
    url: '/report/aj/dashboard/get-design',
    params: {
      reportCode
    }
  })
}

// 保存大屏设计：返回新的版本号
export const designDashboard = async(data) => {
  return await request({ method: 'put', url: '/report/aj/dashboard/design', data })
}

// 组件取数：silent 为 true 时由调用方提示错误
export const getDashboardData = async(data, silent = false) => {
  return await request({
    method: 'post',
    url: '/report/aj/dashboard/get-data',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    silent
  })
}

// 表格分页取数：contextData 带 pageNo、pageSize
export const getDashboardDataPage = async(data, silent = false) => {
  return await request({
    method: 'post',
    url: '/report/aj/dashboard/get-data-page',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    silent
  })
}

// 导出大屏 ZIP
export const exportDashboard = async(params) => {
  return await request({ method: 'get', responseType: 'blob', url: '/report/aj/dashboard/export', params })
}

// 导入大屏 ZIP
export const importDashboard = async(reportCode, file) => {
  const data = new FormData()
  data.append('reportCode', reportCode)
  data.append('file', file)
  return await request({
    method: 'post',
    headers: { 'Content-Type': 'multipart/form-data' },
    url: '/report/aj/dashboard/import',
    data
  })
}
