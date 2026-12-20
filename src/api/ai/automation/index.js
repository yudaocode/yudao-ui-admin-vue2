import request from '@/utils/request'

/** 查询定时任务分页 */
export function getAutomationPage(params) {
  return request({ method: 'get', url: '/ai/automation/page', params })
}

/** 查询定时任务 */
export function getAutomation(id) {
  return request({ method: 'get', url: '/ai/automation/get?id=' + id })
}

/** 新增定时任务 */
export function createAutomation(data) {
  return request({ method: 'post', url: '/ai/automation/create', data })
}

/** 更新定时任务 */
export function updateAutomation(data) {
  return request({ method: 'put', url: '/ai/automation/update', data })
}

/** 更新定时任务状态 */
export function updateAutomationStatus(id, status) {
  return request({ method: 'put', url: '/ai/automation/update-status', params: { id, status }})
}

/** 删除定时任务 */
export function deleteAutomation(id) {
  return request({ method: 'delete', url: '/ai/automation/delete?id=' + id })
}

/** 立即执行一次定时任务，返回执行记录编号 */
export function executeAutomation(id) {
  return request({ method: 'post', url: '/ai/automation/execute', params: { id }})
}

/** 查询定时任务执行记录分页 */
export function getAutomationLogPage(params) {
  return request({ method: 'get', url: '/ai/automation/log/page', params })
}

/** 查询定时任务执行记录 */
export function getAutomationLog(id) {
  return request({ method: 'get', url: '/ai/automation/log/get?id=' + id })
}
