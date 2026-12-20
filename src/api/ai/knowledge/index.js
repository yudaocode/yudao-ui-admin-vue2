import request from '@/utils/request'

// AI 知识库：检索配置
// AI 知识库：解析配置
// AI 知识库：去重配置
// AI 知识库 VO
// AI 知识库市场摘要 VO（只含摘要白名单）
// AI 知识库 API
export const KnowledgeApi = {
  // 查询知识库分页（控制台）
  getKnowledgePage: async(params) => {
    return await request({ method: 'get', url: `/ai/knowledge/page`, params })
  },
  // 查询我的知识库分页
  getKnowledgeMyPage: async(params) => {
    return await request({ method: 'get', url: `/ai/knowledge/my-page`, params })
  },
  // 查询知识库市场分页
  getKnowledgeMarketPage: async(params) => {
    return await request({ method: 'get', url: `/ai/knowledge/market-page`, params })
  },
  // 查询知识库详情
  getKnowledge: async(id) => {
    return await request({ method: 'get', url: `/ai/knowledge/get?id=` + id })
  },
  // 新增我的知识库
  createKnowledgeMy: async(data) => {
    return await request({ method: 'post', url: `/ai/knowledge/create-my`, data })
  },
  // 修改我的知识库
  updateKnowledgeMy: async(data) => {
    return await request({ method: 'put', url: `/ai/knowledge/update-my`, data })
  },
  // 公开/下架知识库（控制台）
  updateKnowledgePublicStatus: async(id, publicStatus) => {
    return await request({
      method: 'put',
      url: `/ai/knowledge/update-public-status`,
      params: {
        id,
        publicStatus
      }
    })
  },
  // 删除我的知识库
  deleteKnowledgeMy: async(id) => {
    return await request({ method: 'delete', url: `/ai/knowledge/delete-my?id=` + id })
  },
  // 召回测试：保存为库配置（searchConfig 逐字段合并；rerankModelId 为空表示关闭重排）
  updateKnowledgeSearchConfig: async(data) => {
    return await request({ method: 'put', url: `/ai/knowledge/update-search-config`, data })
  },
  // 重建向量与全文索引（异步）
  rebuildKnowledgeIndex: async(id) => {
    return await request({ method: 'post', url: `/ai/knowledge/rebuild-index?id=` + id })
  },
  // 获取当前用户可用的知识库简单列表
  getKnowledgeSimpleList: async() => {
    return await request({ method: 'get', url: `/ai/knowledge/simple-list` })
  }
}
