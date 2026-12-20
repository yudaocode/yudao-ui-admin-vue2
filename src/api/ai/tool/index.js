import request from '@/utils/request'

/** 查询工具分页 */
export function getToolPage(params) {
  return request({ method: 'get', url: '/ai/tool/page', params })
}

/** 查询【我的】工具分页 */
export function getToolMyPage(params) {
  return request({ method: 'get', url: '/ai/tool/my-page', params })
}

/** 查询工具市场分页 */
export function getToolMarketPage(params) {
  return request({ method: 'get', url: '/ai/tool/market-page', params })
}

/** 查询工具 */
export function getTool(id) {
  return request({ method: 'get', url: '/ai/tool/get?id=' + id })
}

/** 查询【我的】工具 */
export function getToolMy(id) {
  return request({ method: 'get', url: '/ai/tool/get-my?id=' + id })
}

/** 查询工具精简列表 */
export function getSimpleToolList() {
  return request({ method: 'get', url: '/ai/tool/simple-list' })
}

/** 查询内置工具可绑定的 Bean 名称列表 */
export function getToolBeanNameList() {
  return request({ method: 'get', url: '/ai/tool/bean-name-list' })
}

/** 新增【我的】工具 */
export function createToolMy(data) {
  return request({ method: 'post', url: '/ai/tool/create-my', data })
}

/** 更新【我的】工具 */
export function updateToolMy(data) {
  return request({ method: 'put', url: '/ai/tool/update-my', data })
}

/** 删除【我的】工具 */
export function deleteToolMy(id) {
  return request({ method: 'delete', url: '/ai/tool/delete-my?id=' + id })
}

/** 试运行【我的】工具：按已保存的配置执行 */
export function testToolMy(id, args) {
  return request({ method: 'post', url: '/ai/tool/test-my', data: { id, arguments: args }})
}

/** 更新工具公开状态 */
export function updateToolPublicStatus(id, publicStatus) {
  return request({ method: 'put', url: '/ai/tool/update-public-status', params: { id, publicStatus }})
}
