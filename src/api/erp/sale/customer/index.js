import request from '@/utils/request'

// ERP 客户 API，与 Vue3 /erp/customer controller 保持一致
export function getCustomerPage(query) { return request({ url: '/erp/customer/page', method: 'get', params: query }) }
export function getCustomerSimpleList() { return request({ url: '/erp/customer/simple-list', method: 'get' }) }
export function getCustomer(id) { return request({ url: '/erp/customer/get?id=' + id, method: 'get' }) }
export function createCustomer(data) { return request({ url: '/erp/customer/create', method: 'post', data }) }
export function updateCustomer(data) { return request({ url: '/erp/customer/update', method: 'put', data }) }
export function deleteCustomer(id) { return request({ url: '/erp/customer/delete?id=' + id, method: 'delete' }) }
export function exportCustomer(query) { return request({ url: '/erp/customer/export-excel', method: 'get', params: query, responseType: 'blob' }) }

// 下载客户导入模板
export function importCustomerTemplate() {
  return request({ url: '/erp/customer/get-import-template', method: 'get', responseType: 'blob' })
}

// 客户导入
export function importCustomer(file, updateSupport) {
  const data = new FormData()
  data.append('file', file)
  data.append('updateSupport', updateSupport)
  return request({ url: '/erp/customer/import', method: 'post', data, headers: { 'Content-Type': 'multipart/form-data' }})
}
