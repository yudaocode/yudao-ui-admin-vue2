import request from '@/utils/request'

// 画布文档：节点、连线；预演节点打开 3D 导演
// 画布、3D 导演工程：revision 为 0 表示还没有保存过
// AI 短剧画布、3D 导演 API
export const DramaCanvasApi = {
  getCanvas: async(projectId) => {
    return await request({ method: 'get', url: `/ai/drama/canvas/get?projectId=${projectId}` })
  },
  // 保存画布：返回新的修订号；修订号不一致时报错
  saveCanvas: async(data) => {
    return await request({ method: 'put', url: `/ai/drama/canvas/save`, data })
  },
  getDirector: async(projectId, nodeId) => {
    return await request({
      method: 'get',
      url: `/ai/drama/canvas/get-director?projectId=${projectId}&nodeId=${encodeURIComponent(nodeId)}`
    })
  },
  saveDirector: async(data) => {
    return await request({ method: 'put', url: `/ai/drama/canvas/save-director`, data })
  }
}
