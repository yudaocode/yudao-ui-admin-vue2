import request from '@/utils/request'

// AI 知识库分段 VO
// 召回测试：本次参数（searchConfig 全部可空，逐字段回落到库配置）
// 召回测试：邻近分段
// 召回测试：图片证据
// 召回测试：命中结果
// 召回测试：整体响应
// AI 知识库分段 API
export const KnowledgeChunkApi = {
  // 查询知识库分段分页
  getKnowledgeChunkPage: async(params) => {
    return await request({ method: 'get', url: `/ai/knowledge/chunk/page`, params })
  },
  // 查询知识库分段详情
  getKnowledgeChunk: async(id) => {
    return await request({ method: 'get', url: `/ai/knowledge/chunk/get?id=` + id })
  },
  // 删除知识库分段
  deleteKnowledgeChunk: async(id) => {
    return await request({ method: 'delete', url: `/ai/knowledge/chunk/delete?id=` + id })
  },
  // 新增知识库分段
  createKnowledgeChunk: async(data) => {
    return await request({ method: 'post', url: `/ai/knowledge/chunk/create`, data })
  },
  // 修改知识库分段
  updateKnowledgeChunk: async(data) => {
    return await request({ method: 'put', url: `/ai/knowledge/chunk/update`, data })
  },
  // 修改知识库分段状态
  updateKnowledgeChunkStatus: async(data) => {
    return await request({ method: 'put', url: `/ai/knowledge/chunk/update-status`, data })
  },
  // 导入第二步：分段预览（智能分段会调用模型）
  splitContent: async(data) => {
    return await request({ method: 'post', url: `/ai/knowledge/chunk/split`, data })
  },
  // 智能分段预计调用模型次数（只解析，不调用模型；非智能分段为 0）
  estimateSplitCalls: async(data) => {
    return await request({ method: 'post', url: `/ai/knowledge/chunk/split-estimate`, data })
  },
  // 召回测试
  searchKnowledgeChunk: async(data) => {
    return await request({ method: 'post', url: `/ai/knowledge/chunk/search`, data })
  },
  // 召回对比：同一问题按指定检索模式检索；业务失败不弹全局提示，返回 { failed, msg } 供页面就地展示
  searchKnowledgeChunkForCompare: async(data) => {
    return await request({
      method: 'post',
      url: `/ai/knowledge/chunk/search`,
      data,
      requestKey: `/ai/knowledge/chunk/search#compare-${data.retrievalMode}`,
      transformResponse: [toCompareResponse]
    })
  }
}

// 召回对比：失败结果
/** 把业务错误（code 非 0，且不是需要登录处理的 401）转成成功响应里的失败结果，避免并行请求各自弹出全局错误 */
const toCompareResponse = (raw) => {
  let data = raw
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw)
    } catch {
      return raw
    }
  }
  if (data && typeof data.code === 'number' && data.code !== 0 && data.code !== 401) {
    return {
      code: 0,
      data: {
        failed: true,
        code: data.code,
        msg: data.msg || '检索失败'
      }
    }
  }
  return data
}
