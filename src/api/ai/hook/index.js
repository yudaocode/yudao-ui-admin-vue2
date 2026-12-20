import request from '@/utils/request'

/** 查询 Hook 分页（控制台） */
export function getHookPage(params) {
  return request({ method: 'get', url: '/ai/hook/page', params })
}

/** 查询 Hook（控制台） */
export function getHook(id) {
  return request({ method: 'get', url: '/ai/hook/get?id=' + id })
}

/** 查询已开启的 Hook 精简列表：Agent 表单使用，不含脚本代码 */
export function getSimpleHookList() {
  return request({ method: 'get', url: '/ai/hook/simple-list' })
}

/** 新增自定义 Hook */
export function createHook(data) {
  return request({ method: 'post', url: '/ai/hook/create', data })
}

/** 更新自定义 Hook */
export function updateHook(data) {
  return request({ method: 'put', url: '/ai/hook/update', data })
}

/** 更新 Hook 状态 */
export function updateHookStatus(id, status) {
  return request({ method: 'put', url: '/ai/hook/update-status', params: { id, status }})
}

/** 删除自定义 Hook */
export function deleteHook(id) {
  return request({ method: 'delete', url: '/ai/hook/delete?id=' + id })
}
