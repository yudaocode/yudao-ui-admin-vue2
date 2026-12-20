import request from '@/utils/request'

// AI 模型供应商 API
export const ModelProviderApi = {
  getModelProviderPage: async(params) => request({ method: 'get', url: `/ai/model-provider/page`, params }),
  getModelProviderSimpleList: async() => request({ method: 'get', url: `/ai/model-provider/simple-list` }),
  getModelProvider: async(id) => request({ method: 'get', url: `/ai/model-provider/get?id=` + id }),
  createModelProvider: async(data) => request({ method: 'post', url: `/ai/model-provider/create`, data }),
  updateModelProvider: async(data) => request({ method: 'put', url: `/ai/model-provider/update`, data }),
  deleteModelProvider: async(id) => request({ method: 'delete', url: `/ai/model-provider/delete?id=` + id }),
  testModelProvider: async(id) => request({ method: 'post', url: `/ai/model-provider/test?id=` + id }),
  getRemoteModelList: async(id) =>
    request({ method: 'get', url: `/ai/model-provider/remote-model-list?id=` + id }),
  getImportedModelList: async(id) =>
    request({ method: 'get', url: `/ai/model-provider/imported-model-list?id=` + id }),
  importModelList: async(data) =>
    request({ method: 'post', url: `/ai/model-provider/import-model-list`, data })
}
