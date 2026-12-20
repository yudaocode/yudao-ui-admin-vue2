import request from '@/utils/request'

// AI 语音 VO
// AI 语音生成 Request VO
// AI 语音 API
export const SpeechApi = {
  // 生成语音
  generateSpeech: async(data) => {
    return await request({ method: 'post', url: '/ai/speech/generate', data })
  },
  // 获得【我的】语音分页
  getSpeechMyPage: async(params, silent = false) => {
    return await request({ method: 'get', url: '/ai/speech/my-page', params, silent })
  },
  // 获得【我的】语音：生成中的会同步一次结果
  getSpeechMy: async(id, silent = false) => {
    return await request({ method: 'get', url: '/ai/speech/get-my?id=' + id, silent })
  },
  // 删除【我的】语音
  deleteSpeechMy: async(id) => {
    return await request({ method: 'delete', url: '/ai/speech/delete-my?id=' + id })
  },
  // ================ 语音生成管理 ================

  // 获得语音分页
  getSpeechPage: async(params) => {
    return await request({ method: 'get', url: '/ai/speech/page', params })
  },
  // 获得语音：不存在时返回空
  getSpeech: async(id) => {
    return await request({ method: 'get', url: '/ai/speech/get?id=' + id })
  },
  // 删除语音
  deleteSpeech: async(id) => {
    return await request({ method: 'delete', url: '/ai/speech/delete?id=' + id })
  }
}
