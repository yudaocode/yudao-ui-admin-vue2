import request from '@/utils/request'

// 查询敏感词配置分页
export function getSensitiveWordConfigPage(params) {
  return request({ url: '/ai/sensitive-word-config/page', method: 'get', params })
}

// 查询敏感词配置详情
export function getSensitiveWordConfig(id) {
  return request({ url: '/ai/sensitive-word-config/get', method: 'get', params: { id }})
}

// 新增敏感词配置
export function createSensitiveWordConfig(data) {
  return request({ url: '/ai/sensitive-word-config/create', method: 'post', data })
}

// 修改敏感词配置
export function updateSensitiveWordConfig(data) {
  return request({ url: '/ai/sensitive-word-config/update', method: 'put', data })
}

// 修改敏感词配置状态
export function updateSensitiveWordConfigStatus(id, status) {
  return request({ url: '/ai/sensitive-word-config/update-status', method: 'put', params: { id, status }})
}

// 删除敏感词配置
export function deleteSensitiveWordConfig(id) {
  return request({ url: '/ai/sensitive-word-config/delete', method: 'delete', params: { id }})
}

// 查询启用的敏感词配置，不返回敏感词内容
export function getSimpleSensitiveWordConfigList() {
  return request({ url: '/ai/sensitive-word-config/simple-list', method: 'get' })
}
