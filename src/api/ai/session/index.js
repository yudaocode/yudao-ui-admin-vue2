import request from '@/utils/request'

/** AI 会话信息 */
// AI 会话 API
export const SessionApi = {
  // 创建【我的】会话：可一并保存新会话选择的模型、联网、思考档位
  createSessionMy: async(data) => {
    return await request({ method: 'post', url: `/ai/session/create-my`, data })
  },
  // 修改【我的】会话：字段为空时不修改；reasoningLevel 为空串时恢复模型默认档位
  updateSessionMy: async(data) => {
    return await request({ method: 'put', url: `/ai/session/update-my`, data })
  },
  // 切换【我的】会话模型，modelId 为空时恢复 Agent 默认模型；思考档位恢复为模型默认
  updateSessionModelMy: async(data) => {
    return await request({ method: 'put', url: `/ai/session/update-model-my`, data })
  },
  // 获得【我的】会话
  getSessionMy: async(id) => {
    return await request({ method: 'get', url: `/ai/session/get-my?id=` + id })
  },
  // 删除【我的】会话
  deleteSessionMy: async(id) => {
    return await request({ method: 'delete', url: `/ai/session/delete-my?id=` + id })
  },
  // 获得【我的】会话列表
  getSessionMyList: async(agentId) => {
    return await request({
      method: 'get',
      url: `/ai/session/my-list`,
      params: {
        agentId
      }
    })
  },
  // 获得会话分页（管理端）
  getSessionPage: async(params) => {
    return await request({ method: 'get', url: `/ai/session/page`, params })
  }
}
