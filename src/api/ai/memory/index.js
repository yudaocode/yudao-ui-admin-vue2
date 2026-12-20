import request from '@/utils/request'

/** AI 长期记忆信息 */
// AI 长期记忆 API
export const MemoryApi = {
  // 获得【我的】长期记忆，不存在时返回空
  getMemoryMy: async(agentId) => {
    return await request({ method: 'get', url: `/ai/agent/memory/get-my?agentId=` + agentId })
  },
  // 修改【我的】长期记忆
  updateMemoryMy: async(data) => {
    return await request({ method: 'put', url: `/ai/agent/memory/update-my`, data })
  },
  // 清空【我的】长期记忆：已有对话不会再被归档
  clearMemoryMy: async(agentId) => {
    return await request({ method: 'delete', url: `/ai/agent/memory/clear-my?agentId=` + agentId })
  },
  // 查询长期记忆分页
  getMemoryPage: async(params) => {
    return await request({ method: 'get', url: `/ai/agent/memory/page`, params })
  },
  // 查询长期记忆详情
  getMemory: async(id) => {
    return await request({ method: 'get', url: `/ai/agent/memory/get?id=` + id })
  },
  // 修改长期记忆正文
  updateMemory: async(data) => {
    return await request({ method: 'put', url: `/ai/agent/memory/update`, data })
  },
  // 删除长期记忆，之后会根据历史对话重新生成
  deleteMemory: async(id) => {
    return await request({ method: 'delete', url: `/ai/agent/memory/delete?id=` + id })
  },
  // 批量删除长期记忆
  deleteMemoryList: async(ids) => {
    return await request({ method: 'delete', url: `/ai/agent/memory/delete-list?ids=${ids.join(',')}` })
  }
}
