import request from '@/utils/request'

/** AI 沙箱实例关联的会话 */
/** AI 沙箱实例（容器）信息 */
// AI 沙箱实例 API
export const SandboxInstanceApi = {
  // 查询沙箱实例（容器）分页：已回收的实例仍可查
  getSandboxInstancePage: async(params) => {
    return await request({ method: 'get', url: `/ai/sandbox/instance/page`, params })
  }
}
