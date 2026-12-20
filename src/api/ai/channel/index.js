import request from '@/utils/request'

/** 查询【我的】消息渠道分页 */
export function getChannelMyPage(params) {
  return request({ method: 'get', url: '/ai/channel/my-page', params })
}

/** 查询【我的】消息渠道 */
export function getChannelMy(id) {
  return request({ method: 'get', url: '/ai/channel/get-my?id=' + id })
}

/** 新增【我的】消息渠道 */
export function createChannelMy(data) {
  return request({ method: 'post', url: '/ai/channel/create-my', data })
}

/** 更新【我的】消息渠道 */
export function updateChannelMy(data) {
  return request({ method: 'put', url: '/ai/channel/update-my', data })
}

/** 更新【我的】消息渠道状态 */
export function updateChannelStatusMy(id, status) {
  return request({ method: 'put', url: '/ai/channel/update-status-my', params: { id, status }})
}

/** 删除【我的】消息渠道 */
export function deleteChannelMy(id) {
  return request({ method: 'delete', url: '/ai/channel/delete-my?id=' + id })
}

/** 检测【我的】消息渠道的连接：不保存检测结果 */
export function checkChannelMy(id) {
  return request({ method: 'post', url: '/ai/channel/check-my', params: { id }, timeout: 30000 })
}

/** 按表单里的凭证配置检测消息渠道连接：不保存 */
export function testChannel(data) {
  return request({ method: 'post', url: '/ai/channel/test', data, timeout: 30000 })
}

/** 查询可用的消息渠道精简列表：自己的、已启用的 */
export function getSimpleChannelList() {
  return request({ method: 'get', url: '/ai/channel/simple-list' })
}

/** 查询消息渠道分页（控制台） */
export function getChannelPage(params) {
  return request({ method: 'get', url: '/ai/channel/page', params })
}

/** 更新消息渠道状态（控制台） */
export function updateChannelStatus(id, status) {
  return request({ method: 'put', url: '/ai/channel/update-status', params: { id, status }})
}
