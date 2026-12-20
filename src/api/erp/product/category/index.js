import request from '@/utils/request'

// 查询产品分类列表
export function getProductCategoryList(query) {
  return request({
    url: '/erp/product-category/list',
    method: 'get',
    params: query
  })
}

// 查询产品分类精简列表
export function getProductCategorySimpleList() {
  return request({
    url: '/erp/product-category/simple-list',
    method: 'get'
  })
}

// 查询产品分类详情
export function getProductCategory(id) {
  return request({
    url: '/erp/product-category/get?id=' + id,
    method: 'get'
  })
}

// 新增产品分类
export function createProductCategory(data) {
  return request({
    url: '/erp/product-category/create',
    method: 'post',
    data: data
  })
}

// 修改产品分类
export function updateProductCategory(data) {
  return request({
    url: '/erp/product-category/update',
    method: 'put',
    data: data
  })
}

// 删除产品分类
export function deleteProductCategory(id) {
  return request({
    url: '/erp/product-category/delete?id=' + id,
    method: 'delete'
  })
}

// 导出产品分类 Excel
export function exportProductCategory(query) {
  return request({
    url: '/erp/product-category/export-excel',
    method: 'get',
    params: query,
    responseType: 'blob'
  })
}

// 下载产品分类导入模板
export function importProductCategoryTemplate() {
  return request({ url: '/erp/product-category/get-import-template', method: 'get', responseType: 'blob' })
}

// 产品分类导入
export function importProductCategory(file, updateSupport) {
  const data = new FormData()
  data.append('file', file)
  data.append('updateSupport', updateSupport)
  return request({ url: '/erp/product-category/import', method: 'post', data, headers: { 'Content-Type': 'multipart/form-data' }})
}
