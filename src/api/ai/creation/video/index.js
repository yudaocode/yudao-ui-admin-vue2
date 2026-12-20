import request from '@/utils/request'

// AI 视频其它生成参数：只有部分服务商支持，按模型开放，不支持的不传
// AI 视频 VO
// AI 视频生成 Request VO
// AI 视频 API
export const VideoApi = {
  // ========== 创作 ==========

  // 生成视频
  generateVideo: async(data) => {
    return await request({ method: 'post', url: '/ai/video/generate', data })
  },
  // ========== 我的作品、公开作品 ==========

  // 获得【我的】视频分页
  getVideoMyPage: async(params, silent = false) => {
    return await request({ method: 'get', url: '/ai/video/my-page', params, silent })
  },
  // 获得视频市场分页
  getVideoMarketPage: async(params) => {
    return await request({ method: 'get', url: '/ai/video/market-page', params })
  },
  // 获得视频详情（本人，或已公开）
  getVideoDetail: async(id) => {
    return await request({ method: 'get', url: '/ai/video/get-detail?id=' + id })
  },
  // 删除【我的】视频
  deleteVideoMy: async(id) => {
    return await request({ method: 'delete', url: '/ai/video/delete-my?id=' + id })
  },
  // ========== 视频生成管理 ==========

  // 查询视频分页
  getVideoPage: async(params) => {
    return await request({ method: 'get', url: '/ai/video/page', params })
  },
  // 查询视频详情；不存在（例如已删除）时返回 null
  getVideo: async(id) => {
    return await request({ method: 'get', url: '/ai/video/get?id=' + id })
  },
  // 更新视频：是否公开
  updateVideo: async(data) => {
    return await request({ method: 'put', url: '/ai/video/update', data })
  },
  // 删除视频
  deleteVideo: async(id) => {
    return await request({ method: 'delete', url: '/ai/video/delete?id=' + id })
  }
}
