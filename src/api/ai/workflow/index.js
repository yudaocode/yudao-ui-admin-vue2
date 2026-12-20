import request from '@/utils/request'
export const getWorkflowPage = async(params, scope = 'manager') => {
  return await request({
    method: 'get',
    url: '/ai/workflow/' + (scope === 'manager' ? 'page' : scope + '-page'),
    params
  })
}
export const getWorkflow = async(id, copy) => {
  return await request({ method: 'get', url: '/ai/workflow/get', params: { id, copy }})
}
export const createWorkflow = async(data) => {
  return await request({ method: 'post', url: '/ai/workflow/create', data })
}
export const updateWorkflow = async(data) => {
  return await request({ method: 'put', url: '/ai/workflow/update', data })
}
export const deleteWorkflow = async(id) => {
  return await request({ method: 'delete', url: '/ai/workflow/delete?id=' + id })
}

// 校验工作流图（可未保存），返回 { valid, errors }
export const validateWorkflow = async(data) => {
  return await request({ method: 'post', url: '/ai/workflow/validate', data })
}

export function publishWorkflow(data) {
  return request({ url: '/ai/workflow/publish', method: 'post', data })
}
export function updateWorkflowPublicStatus(id, publicStatus) {
  return request({ url: '/ai/workflow/update-public-status', method: 'put', params: { id, publicStatus }})
}
export function getWorkflowVersionGraph(id) {
  return request({ url: '/ai/workflow/get-version-graph', method: 'get', params: { id }})
}
export function getWorkflowVersions(workflowId) {
  return request({ url: '/ai/workflow/version/list', method: 'get', params: { workflowId }})
}
export function restoreWorkflowVersion(id) {
  return request({ url: '/ai/workflow/version/restore', method: 'put', params: { id }})
}
/** 查询已发布且可用的工作流 */
export function getSimpleWorkflowList() {
  return request({ method: 'get', url: '/ai/workflow/simple-list' })
}
