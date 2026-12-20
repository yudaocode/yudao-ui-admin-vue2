import request from '@/utils/request'

/** AI 沙箱后端参数 */
/** AI 沙箱配置信息 */
/** AI 沙箱配置测试结果 */
// AI 沙箱 API
export const SandboxApi = {
  // 查询沙箱配置分页（控制台）
  getSandboxConfigPage: async(params) => {
    return await request({ method: 'get', url: `/ai/sandbox/page`, params })
  },
  // 查询沙箱配置详情（控制台）
  getSandboxConfig: async(id) => {
    return await request({ method: 'get', url: `/ai/sandbox/get?id=` + id })
  },
  // 查询沙箱配置精简列表（控制台筛选使用，含已停用）
  getSandboxConfigSimpleList: async() => {
    return await request({ method: 'get', url: `/ai/sandbox/simple-list` })
  },
  // 查询当前用户可用的沙箱配置精简列表（Agent 表单使用）
  getUsableSandboxConfigSimpleList: async() => {
    return await request({ method: 'get', url: `/ai/sandbox/usable-simple-list` })
  },
  // 新增沙箱配置
  createSandboxConfig: async(data) => {
    return await request({ method: 'post', url: `/ai/sandbox/create`, data })
  },
  // 修改沙箱配置
  updateSandboxConfig: async(data) => {
    return await request({ method: 'put', url: `/ai/sandbox/update`, data })
  },
  // 开启、停用沙箱配置
  updateSandboxConfigStatus: async(id, status) => {
    return await request({
      method: 'put',
      url: `/ai/sandbox/update-status`,
      params: {
        id,
        status
      }
    })
  },
  // 删除沙箱配置
  deleteSandboxConfig: async(id) => {
    return await request({ method: 'delete', url: `/ai/sandbox/delete?id=` + id })
  },
  // 按表单测试沙箱配置：不保存配置
  testSandboxConfig: async(data) => {
    return await request({ method: 'post', url: `/ai/sandbox/test`, data })
  }
}
