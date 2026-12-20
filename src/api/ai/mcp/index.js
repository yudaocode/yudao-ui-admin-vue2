import request from '@/utils/request'

/** AI MCP 信息 */
/** AI MCP 测试连接请求：只含连接字段 */
/** AI MCP 工具信息 */
/** AI MCP 连通测试结果 */
// AI MCP API
export const McpApi = {
  // 查询 MCP 分页（控制台）：不含请求头、环境变量
  getMcpPage: async(params) => {
    return await request({ method: 'get', url: `/ai/mcp/page`, params })
  },
  // 查询我的 MCP 分页
  getMcpMyPage: async(params) => {
    return await request({ method: 'get', url: `/ai/mcp/my-page`, params })
  },
  // 查询 MCP 市场分页：不含连接配置
  getMcpMarketPage: async(params) => {
    return await request({ method: 'get', url: `/ai/mcp/market-page`, params })
  },
  // 查询 MCP 详情（控制台）：不含请求头、环境变量
  getMcp: async(id) => {
    return await request({ method: 'get', url: `/ai/mcp/get?id=` + id })
  },
  // 查询我的 MCP 详情
  getMcpMy: async(id) => {
    return await request({ method: 'get', url: `/ai/mcp/get-my?id=` + id })
  },
  // 查询当前用户可用的 MCP 精简列表
  getMcpSimpleList: async() => {
    return await request({ method: 'get', url: `/ai/mcp/simple-list` })
  },
  // 新增我的 MCP
  createMcpMy: async(data) => {
    return await request({ method: 'post', url: `/ai/mcp/create-my`, data })
  },
  // 修改我的 MCP：完整表单，或仅传 { id, allowedTools } 只更新允许的工具
  updateMcpMy: async(data) => {
    return await request({ method: 'put', url: `/ai/mcp/update-my`, data })
  },
  // 上架/下架 MCP 到市场（控制台）
  updateMcpPublicStatus: async(id, publicStatus) => {
    return await request({
      method: 'put',
      url: `/ai/mcp/update-public-status`,
      params: {
        id,
        publicStatus
      }
    })
  },
  // 删除我的 MCP
  deleteMcpMy: async(id) => {
    return await request({ method: 'delete', url: `/ai/mcp/delete-my?id=` + id })
  },
  // 按表单连接配置测试我的 MCP 连通：不保存配置、不刷新工具快照（新增、编辑弹窗使用）
  testMcp: async(data) => {
    return await request({ method: 'post', url: `/ai/mcp/test-connect`, data })
  }
}
