import request from '@/utils/request'

// AI 音乐 VO
// AI 音乐生成（灵感、自定义） Request VO
// AI 音乐续写 Request VO
// AI 音乐上传 Request VO
// AI 音乐歌词 Response VO
// AI 音乐 API
export const MusicApi = {
  // ========== 创作 ==========

  // 生成音乐（灵感、自定义）
  generateMusic: async(data) => {
    return await request({ method: 'post', url: '/ai/music/generate', data })
  },
  // 续写音乐
  extendMusic: async(data) => {
    return await request({ method: 'post', url: '/ai/music/extend', data })
  },
  // 拼接音乐
  concatMusic: async(id) => {
    return await request({
      method: 'post',
      url: '/ai/music/concat',
      data: {
        id
      }
    })
  },
  // 上传音乐
  uploadMusic: async(data) => {
    return await request({ method: 'post', url: '/ai/music/upload', data })
  },
  // 生成歌词
  generateLyric: async(prompt) => {
    return await request({
      method: 'post',
      url: '/ai/music/generate-lyric',
      data: {
        prompt
      }
    })
  },
  // ========== 我的作品、音乐市场 ==========

  // 获得【我的】音乐分页
  getMusicMyPage: async(params, silent = false) => {
    return await request({ method: 'get', url: '/ai/music/my-page', params, silent })
  },
  // 获得音乐市场分页
  getMusicMarketPage: async(params) => {
    return await request({ method: 'get', url: '/ai/music/market-page', params })
  },
  // 获得音乐详情（本人，或已公开）
  getMusicDetail: async(id) => {
    return await request({ method: 'get', url: '/ai/music/get-detail?id=' + id })
  },
  // 修改【我的】音乐：名称、封面
  updateMyMusic: async(data) => {
    return await request({ method: 'put', url: '/ai/music/update-my', data })
  },
  // 删除【我的】音乐
  deleteMusicMy: async(id) => {
    return await request({ method: 'delete', url: '/ai/music/delete-my?id=' + id })
  },
  // 记录播放
  playMusic: async(id) => {
    return await request({ method: 'post', url: '/ai/music/play?id=' + id })
  },
  // ========== 音乐生成管理 ==========

  // 查询音乐分页
  getMusicPage: async(params) => {
    return await request({ method: 'get', url: `/ai/music/page`, params })
  },
  // 查询音乐详情；不存在（例如已删除）时返回 null
  getMusic: async(id) => {
    return await request({ method: 'get', url: `/ai/music/get?id=` + id })
  },
  // 更新音乐
  updateMusic: async(data) => {
    return await request({ method: 'put', url: '/ai/music/update', data })
  },
  // 删除音乐
  deleteMusic: async(id) => {
    return await request({ method: 'delete', url: `/ai/music/delete?id=` + id })
  }
}
