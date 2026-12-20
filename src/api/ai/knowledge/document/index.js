import request from '@/utils/request'

// AI 知识库文档 VO
// AI 知识库文档处理进度 VO
// AI 知识库文档分段规则
// AI 知识库文档预览 VO
// AI 知识库文档图片 VO
// 导入预览处理结果：0 导入；1 拒绝（整批不能提交）；2 跳过；3 覆盖旧文档；4 不导入
// 批量导入的单个文件结果；changed 为 true 表示与导入预览时的预期不一致，该文件未导入，需重新预览确认
// 批量导入结果
// AI 知识库文档 API
export const KnowledgeDocumentApi = {
  createKnowledgeDocument(data) {
    return request({ url: '/ai/knowledge/document/create', method: 'post', data })
  },
  updateKnowledgeDocumentStatus(data) {
    return request({ url: '/ai/knowledge/document/update-status', method: 'put', data })
  },
  // 查询知识库文档分页
  getKnowledgeDocumentPage: async(params) => {
    return await request({ method: 'get', url: `/ai/knowledge/document/page`, params })
  },
  // 查询知识库文档详情
  getKnowledgeDocument: async(id) => {
    return await request({ method: 'get', url: `/ai/knowledge/document/get?id=` + id })
  },
  // 轮询文档处理进度
  getKnowledgeDocumentProcessList: async(ids) => {
    return await request({
      method: 'get',
      url: `/ai/knowledge/document/get-process-list`,
      params: {
        ids: ids.join(',')
      }
    })
  },
  // 文档预览：类型参见 AiKnowledgeDocumentPreviewTypeEnum
  previewKnowledgeDocument: async(id, type) => {
    return await request({
      method: 'get',
      url: `/ai/knowledge/document/preview`,
      params: {
        id,
        type
      }
    })
  },
  // 导入预览：按库的去重配置逐个文件判定
  previewKnowledgeDocumentImport: async(data) => {
    return await request({ method: 'post', url: `/ai/knowledge/document/import-preview`, data })
  },
  // 新增知识库文档（多个，本地文件或远程链接）；带上导入预览的预期（expectedXxx）时，提交会核对
  createKnowledgeDocumentList: async(data) => {
    return await request({ method: 'post', url: `/ai/knowledge/document/create-list`, data })
  },
  // 修改文档名称与分段规则（不会自动重切）
  updateKnowledgeDocument: async(data) => {
    return await request({ method: 'put', url: `/ai/knowledge/document/update`, data })
  },
  // 重新分段：沿用已解析正文，按当前分段规则重切；智能分段会重新调用模型
  rechunkKnowledgeDocument: async(id) => {
    return await request({ method: 'post', url: `/ai/knowledge/document/rechunk?id=` + id })
  },
  // 重新处理（重新解析 + 重切），支持批量
  reprocessKnowledgeDocumentList: async(ids) => {
    return await request({
      method: 'post',
      url: `/ai/knowledge/document/reprocess`,
      params: {
        ids: ids.join(',')
      }
    })
  },
  // 删除知识库文档
  deleteKnowledgeDocument: async(id) => {
    return await request({ method: 'delete', url: `/ai/knowledge/document/delete?id=` + id })
  },
  // 批量删除知识库文档
  deleteKnowledgeDocumentList: async(ids) => {
    return await request({
      method: 'delete',
      url: `/ai/knowledge/document/delete-list`,
      params: {
        ids: ids.join(',')
      }
    })
  },
  // 查询文档的图片列表
  getKnowledgeDocumentImageList: async(documentId) => {
    return await request({
      method: 'get',
      url: `/ai/knowledge/document-image/list`,
      params: {
        documentId
      }
    })
  }
}
