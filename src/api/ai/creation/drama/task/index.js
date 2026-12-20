import request from '@/utils/request'

// AI 短剧生成任务 VO
// AI 短剧生成任务 API（管理）
export const DramaTaskApi = {
  getTaskPage: async(params) => {
    return await request({ method: 'get', url: `/ai/drama/task/page`, params })
  },
  resubmitTask: async(type, id) => {
    return await request({
      method: 'put',
      url: `/ai/drama/task/resubmit`,
      data: {
        type,
        id
      }
    })
  },
  syncTask: async(type, id) => {
    return await request({
      method: 'put',
      url: `/ai/drama/task/sync`,
      data: {
        type,
        id
      }
    })
  },
  updateTaskFail: async(type, id) => {
    return await request({
      method: 'put',
      url: `/ai/drama/task/update-fail`,
      data: {
        type,
        id
      }
    })
  }
}
