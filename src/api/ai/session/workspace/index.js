import request from '@/utils/request'

export function getSessionWorkspaceMy(sessionId) {
  return request({ url: '/ai/session/workspace/get-my', method: 'get', params: { sessionId }})
}
export function uploadSessionWorkspaceFileMy(sessionId, directory, unzip, file) {
  const data = new FormData()
  data.append('sessionId', sessionId)
  data.append('directory', directory)
  data.append('unzip', String(unzip))
  data.append('file', file)
  return request({
    url: '/ai/session/workspace/upload-my',
    method: 'post',
    headers: { 'Content-Type': 'multipart/form-data' },
    data
  })
}
export function deleteSessionWorkspaceFileListMy(sessionId, paths) {
  return request({ url: '/ai/session/workspace/delete-my', method: 'delete', data: { sessionId, paths }})
}
export function clearSessionWorkspaceMy(sessionId) {
  return request({ url: '/ai/session/workspace/clear-my', method: 'delete', params: { sessionId }})
}
export function downloadSessionWorkspaceFileMy(sessionId, path) {
  return request({
    url: '/ai/session/workspace/download-my',
    method: 'get',
    responseType: 'blob',
    params: { sessionId, path }
  })
}
export function downloadSessionWorkspaceZipMy(sessionId, paths) {
  return request({
    url: '/ai/session/workspace/download-zip-my',
    method: 'post',
    responseType: 'blob',
    data: { sessionId, paths }
  })
}
