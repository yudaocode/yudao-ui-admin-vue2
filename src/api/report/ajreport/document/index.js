import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'
import request from '@/utils/request'

/** 数据报表设计内容（Excel、Word、PDF 共用）：设计详情是模板，预览是填好数据的结果 */
/** 保存数据报表设计请求 */
/** 数据报表预览、导出、打印请求 */
/** 导入提示：不保留、降级或去掉的内容 */
/** 导入结果：转换后的快照（未保存）与提示 */
/** Excel 填报处理器：只能选后端已注册的 Java 处理器 */
/** Excel 填报项：位置是按数据集展开后的工作簿坐标（从 0 开始） */
/** Excel 填报详情：展开后的工作簿快照与填报项 */
/** Excel 填报提交 */
// 查询数据报表分页
export const getDocumentPage = async(params) => {
  return await request({ method: 'get', url: '/report/aj/document/page', params })
}

// 查询数据报表详情：基本信息、可见范围，不含设计内容
export const getDocument = async(id) => {
  return await request({ method: 'get', url: '/report/aj/document/get?id=' + id })
}

// 新增数据报表
export const createDocument = async(data) => {
  return await request({ method: 'post', url: '/report/aj/document/create', data })
}

// 修改数据报表：必须带 version
export const updateDocument = async(data) => {
  return await request({ method: 'put', url: '/report/aj/document/update', data })
}

// 删除数据报表，同时撤销分享
export const deleteDocument = async(id) => {
  return await request({ method: 'delete', url: '/report/aj/document/delete?id=' + id })
}

// 批量删除数据报表
export const deleteDocumentList = async(ids) => {
  return await request({
    method: 'delete',
    url: '/report/aj/document/delete-list',
    params: {
      ids: ids.join(',')
    }
  })
}

// 复制数据报表：分享不复制
export const copyDocument = async(data) => {
  return await request({ method: 'post', url: '/report/aj/document/copy', data })
}

// 查询数据报表设计内容
export const getDocumentDesign = async(reportCode) => {
  return await request({
    method: 'get',
    url: '/report/aj/document/get-design',
    params: {
      reportCode
    }
  })
}

// 保存数据报表设计：返回新的版本号
// TODO CANCEL @AI：保存后，为什么要返回新的噢？不是应该重新加载下最新的数据么？和目前交互有关系？
// 有关系：保存后设计器继续编辑，下次保存要带版本号做并发校验（5 个设计器都用返回值更新）；重新加载要多一次请求，
// 还会重建画布、丢掉撤销记录和选区，且可能静默读到别人随后保存的版本，绕过冲突提示
export const designDocument = async(data) => {
  return await request({ method: 'put', url: '/report/aj/document/design', data })
}

// 预览数据报表：PDF 报表只返回填好数据的快照，由浏览器生成 PDF
export const previewDocument = async(data) => {
  return await request({
    method: 'post',
    url: '/report/aj/document/preview',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

// 导入文件：只转换成 type 对应的快照，不保存
export const importDocument = async(type, file) => {
  const data = new FormData()
  data.append('file', file)
  // upload 返回整个响应体
  const res = await request({
    method: 'post',
    headers: { 'Content-Type': 'multipart/form-data' },
    url: '/report/aj/document/import',
    params: {
      type
    },
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
  return res.data
}

// 导出数据报表：返回文件流
export const exportDocument = async(data) => {
  return await request({
    method: 'post',
    url: '/report/aj/document/export',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })
}

// Word 打印时请求排版后的 PDF，Excel 和 PDF 查看器分别使用导出和预览结果
export const printDocument = async(data) => {
  return await request({
    method: 'post',
    url: '/report/aj/document/print',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })
}

// 获得 Excel 填报处理器列表（设计器选择用）
export const getFillHandlerList = async() => {
  return await request({ method: 'get', url: '/report/aj/document/fill/handler-list' })
}

// 获得 Excel 填报详情：按查询参数展开模板并回显填报项
export const getDocumentFill = async(data) => {
  return await request({
    method: 'post',
    url: '/report/aj/document/fill/get',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

// 提交 Excel 填报：服务端按当前保存的模板校验后交给处理器在事务中写入
export const submitDocumentFill = async(data) => {
  return await request({ method: 'post', url: '/report/aj/document/fill/submit', data })
}

export const DocumentApi = {
  getDocumentPage,
  getDocument,
  createDocument,
  updateDocument,
  deleteDocument,
  deleteDocumentList,
  copyDocument,
  getDocumentDesign,
  designDocument,
  previewDocument,
  importDocument,
  exportDocument,
  printDocument,
  getFillHandlerList,
  getDocumentFill,
  submitDocumentFill
}
