import request from '@/utils/request'

// AI 请求日志 VO
// AI 请求日志统计 VO
// AI 请求日志 API
export const RequestLogApi = {
  // 查询请求日志分页
  getRequestLogPage: async(params) => {
    return await request({ method: 'get', url: `/ai/request-log/page`, params })
  },
  // 查询请求日志详情
  getRequestLog: async(id) => {
    return await request({ method: 'get', url: `/ai/request-log/get?id=` + id })
  },
  // 查询请求日志统计
  getRequestLogStatistics: async(params) => {
    return await request({ method: 'get', url: `/ai/request-log/statistics`, params })
  }
}
