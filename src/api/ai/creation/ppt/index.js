import request from '@/utils/request'

// AI PPT 幻灯片的图片版本 VO
// AI PPT 幻灯片（一页） VO
// AI PPT VO
// AI PPT 生成 Request VO
const EXPORT_TIMEOUT = 5 * 60 * 1000 // 导出需要逐页下载图片，超时时间放宽到 5 分钟

// AI PPT API
export const PptApi = {
  // ========== 创作 ==========

  // 生成 PPT：上传材料时只提交文件地址，由后端按地址读取
  generatePpt: async(data) => {
    return await request({ method: 'post', url: '/ai/ppt/generate', data })
  },
  // 继续生成【我的】PPT
  resumePptMy: async(id) => {
    return await request({ method: 'post', url: '/ai/ppt/resume-my?id=' + id })
  },
  // 重绘【我的】PPT 的一页
  redrawSlideMy: async(data) => {
    return await request({ method: 'post', url: '/ai/ppt/redraw-slide-my', data })
  },
  // 切换【我的】PPT 一页的当前图
  updateSlideImageMy: async(data) => {
    return await request({ method: 'put', url: '/ai/ppt/update-slide-image-my', data })
  },
  // ========== 我的 PPT ==========

  // 获得【我的】PPT 分页
  getPptMyPage: async(params, silent = false) => {
    return await request({ method: 'get', url: '/ai/ppt/my-page', params, silent })
  },
  // 获得【我的】PPT
  getPptMy: async(id) => {
    return await request({ method: 'get', url: '/ai/ppt/get-my?id=' + id })
  },
  // 导出【我的】PPT
  exportPptMy: async(id, format) => {
    return await request({
      method: 'get',
      responseType: 'blob',
      url: '/ai/ppt/export-my',
      params: {
        id,
        format
      },
      timeout: EXPORT_TIMEOUT
    })
  },
  // 删除【我的】PPT
  deletePptMy: async(id) => {
    return await request({ method: 'delete', url: '/ai/ppt/delete-my?id=' + id })
  },
  // ========== PPT 生成管理 ==========

  // 查询 PPT 分页
  getPptPage: async(params) => {
    return await request({ method: 'get', url: '/ai/ppt/page', params })
  },
  // 查询 PPT 详情
  getPpt: async(id) => {
    return await request({ method: 'get', url: '/ai/ppt/get?id=' + id })
  },
  // 导出 PPT
  exportPpt: async(id, format) => {
    return await request({
      method: 'get',
      responseType: 'blob',
      url: '/ai/ppt/export',
      params: {
        id,
        format
      },
      timeout: EXPORT_TIMEOUT
    })
  },
  // 删除 PPT
  deletePpt: async(id) => {
    return await request({ method: 'delete', url: '/ai/ppt/delete?id=' + id })
  }
}
