import request from '@/utils/request'

// ERP 供应商 API，与 Vue3 /erp/supplier controller 保持一致
export function getSupplierPage(query) { return request({ url: '/erp/supplier/page', method: 'get', params: query }) }
export function getSupplierSimpleList() { return request({ url: '/erp/supplier/simple-list', method: 'get' }) }
export function getSupplier(id) { return request({ url: '/erp/supplier/get?id=' + id, method: 'get' }) }
export function createSupplier(data) { return request({ url: '/erp/supplier/create', method: 'post', data }) }
export function updateSupplier(data) { return request({ url: '/erp/supplier/update', method: 'put', data }) }
export function deleteSupplier(id) { return request({ url: '/erp/supplier/delete?id=' + id, method: 'delete' }) }
export function exportSupplier(query) { return request({ url: '/erp/supplier/export-excel', method: 'get', params: query, responseType: 'blob' }) }

// 下载供应商导入模板
export function importSupplierTemplate() {
  return request({ url: '/erp/supplier/get-import-template', method: 'get', responseType: 'blob' })
}

// 供应商导入
export function importSupplier(file, updateSupport) {
  const data = new FormData()
  data.append('file', file)
  data.append('updateSupport', updateSupport)
  return request({ url: '/erp/supplier/import', method: 'post', data, headers: { 'Content-Type': 'multipart/form-data' }})
}
