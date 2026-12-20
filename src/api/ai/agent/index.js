import request from '@/utils/request'

/** AI Agent 信息 */
/** AI Agent 草稿 */
// AI Agent API
export const AgentApi = {
  // 查询我的 Agent 分页
  getAgentMyPage: async(params) => {
    return await request({ method: 'get', url: `/ai/agent/my-page`, params })
  },
  // 查询我的 Agent 详情
  getAgentMy: async(id) => {
    return await request({ method: 'get', url: `/ai/agent/get-my?id=` + id })
  },
  // 新增我的 Agent
  createAgentMy: async(data) => {
    return await request({ method: 'post', url: `/ai/agent/create-my`, data })
  },
  // 修改我的 Agent
  updateAgentMy: async(data) => {
    return await request({ method: 'put', url: `/ai/agent/update-my`, data })
  },
  // 删除我的 Agent
  deleteAgentMy: async(id) => {
    return await request({ method: 'delete', url: `/ai/agent/delete-my?id=` + id })
  },
  // 根据描述生成 Agent 草稿：整份一次返回，只用于填充未保存的表单，不落库；
  // signal 用于关闭弹窗时丢弃进行中的请求，取消不弹出错误提示
  generateAgentDraft: async(data, signal) => {
    return await request({
      method: 'post',
      url: `/ai/agent/generate-draft`,
      data,
      timeout: 120000,
      signal,
      silentCancel: true
    })
  },
  // 查询 Agent 市场分页
  getAgentMarketPage: async(params) => {
    return await request({ method: 'get', url: `/ai/agent/market-page`, params })
  },
  // 查询当前用户可用的 Agent 精简列表
  getAgentSimpleList: async() => {
    return await request({ method: 'get', url: `/ai/agent/simple-list` })
  },
  // 查询 Agent 分页（控制台）
  getAgentPage: async(params) => {
    return await request({ method: 'get', url: `/ai/agent/page`, params })
  },
  // 查询 Agent 精简列表（控制台）：同租户全部 Agent，含编号、名称、头像；status 为空时不过滤
  getAgentAdminSimpleList: async(status) => {
    return await request({
      method: 'get',
      url: `/ai/agent/admin-simple-list`,
      params: {
        status
      }
    })
  },
  // 修改 Agent 状态
  updateAgentStatus: async(id, status) => {
    return await request({
      method: 'put',
      url: `/ai/agent/update-status`,
      data: {
        id,
        status
      }
    })
  },
  // 上架/下架市场
  updateAgentPublicStatus: async(id, publicStatus) => {
    return await request({
      method: 'put',
      url: `/ai/agent/update-public-status`,
      params: {
        id,
        publicStatus
      }
    })
  }
}
