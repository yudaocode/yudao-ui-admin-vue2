import request from '@/utils/request'

/** AI 用量筛选条件 */
/** AI 用量汇总 */
/** AI 用量趋势点 */
/** AI 用量明细 */
/** AI【我的】使用概览的按日趋势 */
/** AI【我的】使用概览的 Agent 分布 */
/** AI【我的】使用概览 */
// AI 用量分析 API
export const UsageApi = {
  // 获得【我的】使用概览：只统计当前登录用户
  getUsageMy: async(days) => {
    return await request({
      method: 'get',
      url: `/ai/usage/summary-my`,
      params: {
        days
      }
    })
  },
  // 获得用量汇总
  getUsageSummary: async(params) => {
    return await request({ method: 'get', url: `/ai/usage/summary`, params })
  },
  // 获得用量趋势
  getUsageTrendList: async(params) => {
    return await request({ method: 'get', url: `/ai/usage/trend`, params })
  },
  // 获得用量明细分页
  getUsagePage: async(params) => {
    return await request({ method: 'get', url: `/ai/usage/page`, params })
  }
}
