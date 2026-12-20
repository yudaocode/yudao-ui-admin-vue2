import request from '@/utils/request'

// AI 绘图 VO
// AI 绘图输入图片
// AI 绘图通用模型的绘制参数
// AI 绘图 Midjourney 的绘制参数
// AI 绘图 Seedream 的绘制参数
// AI 绘图（通用模型、Seedream）Request VO
// Midjourney 文生图、图生图、一致性 Request VO
// Midjourney 融图 Request VO
// Midjourney 换脸 Request VO
// Midjourney 按钮动作 Request VO
// Midjourney 局部重绘 Request VO
// Midjourney 按钮
// AI 图片 API
export const ImageApi = {
  // 获取【我的】绘图分页
  getImagePageMy: async(params, silent = false) => {
    return await request({ method: 'get', url: `/ai/image/my-page`, params, silent })
  },
  // 获取图片市场分页
  getImageMarketPage: async(params) => {
    return await request({ method: 'get', url: `/ai/image/market-page`, params })
  },
  // 获取图片市场详情
  getImageMarketDetail: async(id) => {
    return await request({ method: 'get', url: `/ai/image/market-detail?id=${id}` })
  },
  // 获取【我的】绘图记录
  getImageMy: async(id) => {
    return await request({ method: 'get', url: `/ai/image/get-my?id=${id}` })
  },
  // 获取【我的】绘图记录列表
  getImageListMyByIds: async(ids) => {
    return await request({
      method: 'get',
      url: `/ai/image/my-list-by-ids`,
      params: {
        ids: ids.join(',')
      }
    })
  },
  // 生成图片
  drawImage: async(data) => {
    return await request({ method: 'post', url: `/ai/image/draw`, data })
  },
  // 生成专业绘画指令
  optimizePrompt: async(prompt) => {
    return await request({
      method: 'post',
      url: `/ai/image/optimize-prompt`,
      data: {
        prompt
      }
    })
  },
  // 删除【我的】绘画记录
  deleteImageMy: async(id) => {
    return await request({ method: 'delete', url: `/ai/image/delete-my?id=${id}` })
  },
  // ================ midjourney 专属 ================

  // 【Midjourney】文生图、图生图、一致性
  midjourneyImagine: async(data) => {
    return await request({ method: 'post', url: `/ai/image/midjourney/imagine`, data })
  },
  // 【Midjourney】融图
  midjourneyBlend: async(data) => {
    return await request({ method: 'post', url: `/ai/image/midjourney/blend`, data })
  },
  // 【Midjourney】换脸
  midjourneySwapFace: async(data) => {
    return await request({ method: 'post', url: `/ai/image/midjourney/swap-face`, data })
  },
  // 【Midjourney】Action 操作（二次生成图片）
  midjourneyAction: async(data) => {
    return await request({ method: 'post', url: `/ai/image/midjourney/action`, data })
  },
  // 【Midjourney】局部重绘
  midjourneyModal: async(data) => {
    return await request({ method: 'post', url: `/ai/image/midjourney/modal`, data })
  },
  // ================ 图片生成管理 ================

  // 查询绘画分页
  getImagePage: async(params) => {
    return await request({ method: 'get', url: `/ai/image/page`, params })
  },
  // 查询绘画详情
  getImage: async(id) => {
    return await request({ method: 'get', url: `/ai/image/get?id=${id}` })
  },
  // 更新绘画发布状态
  updateImage: async(data) => {
    return await request({ method: 'put', url: '/ai/image/update', data })
  },
  // 删除绘画
  deleteImage: async(id) => {
    return await request({ method: 'delete', url: `/ai/image/delete?id=` + id })
  }
}
