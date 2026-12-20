import request from '@/utils/request'

// AI 语音识别 VO
const RECOGNIZE_TIMEOUT = 2 * 60 * 1000 // 同步识别，超时时间放宽到 2 分钟

// AI 语音识别 API
export const AsrApi = {
  // 识别音频中的语音：音频先上传到文件服务，同步返回识别记录，成功、失败都会新增一条记录
  // TODO DONE @AI：能不能是 url 噢。类似别的模块，都是上传后，然后服务端 get 后操作的哈；（已改：浏览器转为 WAV 后先上传到文件服务，只提交 fileUrl，服务端下载后识别并保存记录）
  recognizeAsr: async(data) => {
    return await request({ method: 'post', url: '/ai/asr/recognize', data, timeout: RECOGNIZE_TIMEOUT })
  },
  // 获得【我的】识别记录分页
  getAsrMyPage: async(params, silent = false) => {
    return await request({ method: 'get', url: '/ai/asr/my-page', params, silent })
  },
  // 获得【我的】识别记录
  getAsrMy: async(id) => {
    return await request({ method: 'get', url: '/ai/asr/get-my?id=' + id })
  },
  // 删除【我的】识别记录
  deleteAsrMy: async(id) => {
    return await request({ method: 'delete', url: '/ai/asr/delete-my?id=' + id })
  },
  // ================ 语音识别管理 ================

  // 获得识别记录分页
  getAsrPage: async(params) => {
    return await request({ method: 'get', url: '/ai/asr/page', params })
  },
  // 获得识别记录：不存在时返回空
  getAsr: async(id) => {
    return await request({ method: 'get', url: '/ai/asr/get?id=' + id })
  },
  // 删除识别记录
  deleteAsr: async(id) => {
    return await request({ method: 'delete', url: '/ai/asr/delete?id=' + id })
  }
}
