import request from '@/utils/request'

// AI 文字识别 VO
// AI 文字识别模型 VO：不包含密钥
const RECOGNIZE_TIMEOUT = 2 * 60 * 1000 // 同步识别，超时时间放宽到 2 分钟

// AI 文字识别 API
export const OcrApi = {
  // 获得可用的文字识别模型列表
  getOcrModelList: async() => {
    return await request({ method: 'get', url: '/ai/ocr/model-list' })
  },
  // 识别图片中的文字：图片先上传到文件服务，同步返回识别记录，成功、失败都会新增一条记录
  recognizeOcr: async(data) => {
    return await request({ method: 'post', url: '/ai/ocr/recognize', data, timeout: RECOGNIZE_TIMEOUT })
  },
  // 获得【我的】识别记录分页
  getOcrMyPage: async(params, silent = false) => {
    return await request({ method: 'get', url: '/ai/ocr/my-page', params, silent })
  },
  // 获得【我的】识别记录
  getOcrMy: async(id) => {
    return await request({ method: 'get', url: '/ai/ocr/get-my?id=' + id })
  },
  // 删除【我的】识别记录
  deleteOcrMy: async(id) => {
    return await request({ method: 'delete', url: '/ai/ocr/delete-my?id=' + id })
  },
  // ================ 图片识别管理 ================

  // 获得识别记录分页
  getOcrPage: async(params) => {
    return await request({ method: 'get', url: '/ai/ocr/page', params })
  },
  // 获得识别记录：不存在时返回空
  getOcr: async(id) => {
    return await request({ method: 'get', url: '/ai/ocr/get?id=' + id })
  },
  // 删除识别记录
  deleteOcr: async(id) => {
    return await request({ method: 'delete', url: '/ai/ocr/delete?id=' + id })
  }
}
