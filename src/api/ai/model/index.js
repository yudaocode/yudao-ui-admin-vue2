import request from '@/utils/request'

// AI 模型 VO
// AI 模型的思考配置
// AI 模型的思考档位
/** AI 模型验证结果 */
// AI 模型 API
export const ModelApi = {
  // 查询模型分页
  getModelPage: async(params) => {
    return await request({ method: 'get', url: `/ai/model/page`, params })
  },
  // 获得模型列表
  getModelSimpleList: async(type, platform) => {
    return await request({
      method: 'get',
      url: `/ai/model/simple-list`,
      params: {
        type,
        platform
      }
    })
  },
  // 查询模型详情
  getModel: async(id) => {
    return await request({ method: 'get', url: `/ai/model/get?id=` + id })
  },
  // 新增模型
  createModel: async(data) => {
    return await request({ method: 'post', url: `/ai/model/create`, data })
  },
  // 修改模型
  updateModel: async(data) => {
    return await request({ method: 'put', url: `/ai/model/update`, data })
  },
  // 删除模型
  deleteModel: async(id) => {
    return await request({ method: 'delete', url: `/ai/model/delete?id=` + id })
  },
  // 验证模型：按类型实际调用一次（对话、嵌入、重排），文字识别只校验配置
  testModel: async(id) => {
    return await request({ method: 'post', url: `/ai/model/test?id=` + id })
  }
}
