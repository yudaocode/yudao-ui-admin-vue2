import request from '@/utils/request'

/** 指定编号更新对应版本，未指定则新增版本 */
export function updateDramaScript(data) {
  return request({ method: 'put', url: '/ai/drama/script/update', data })
}

export function getScriptList(projectId) {
  return request({ method: 'get', url: '/ai/drama/script/list', params: { projectId }})
}

export function importStoryboards(data) {
  return request({ method: 'post', url: '/ai/drama/script/import-storyboard-list', data })
}

export function generate(data) {
  return request({ method: 'post', url: '/ai/drama/script/generate', data, timeout: 300000 })
}

export function polish(data) {
  return request({ method: 'post', url: '/ai/drama/script/polish', data, timeout: 300000 })
}

export function analyzeAssetList(data) {
  return request({ method: 'post', url: '/ai/drama/script/analyze-asset-list', data, timeout: 300000 })
}

export function generateStoryboardList(data) {
  return request({ method: 'post', url: '/ai/drama/script/generate-storyboard-list', data, timeout: 300000 })
}

export function planStoryboardList(data) {
  return request({ method: 'post', url: '/ai/drama/script/plan-storyboard-list', data, timeout: 300000 })
}

export function generatePhotographyRules(data) {
  return request({
    method: 'post',
    url: '/ai/drama/script/generate-photography-rules',
    data,
    timeout: 300000
  })
}

export function generateActingNotes(data) {
  return request({ method: 'post', url: '/ai/drama/script/generate-acting-notes', data, timeout: 300000 })
}

export function planFrameList(data) {
  return request({ method: 'post', url: '/ai/drama/script/plan-frame-list', data, timeout: 300000 })
}
