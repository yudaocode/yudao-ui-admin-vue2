import request from '@/utils/request'

// AI 工作流运行
// AI 工作流节点运行摘要；没有记录的节点即未执行
// AI 工作流节点运行详情：解析引用后的输入与输出
// 画布调试：运行当前画布（可未保存修改），工作流需已保存
// 人工确认：提交表单值，第一个有效提交生效并从挂起处继续
// 手动运行：运行已保存的工作流定义
// AI 工作流运行 API
export const WorkflowRunApi = {
  // 试跑单个节点
  debugWorkflowNode: (data) => request({ method: 'post', url: '/ai/workflow/run/debug-node', data }),
  // 画布调试，返回运行编号
  debugWorkflowRun: async(data) => {
    return await request({ method: 'post', url: `/ai/workflow/run/debug`, data })
  },
  // 手动运行已保存的工作流，返回运行编号
  createWorkflowRun: async(data) => {
    return await request({ method: 'post', url: `/ai/workflow/run/create`, data })
  },
  // 停止运行
  stopWorkflowRun: async(id) => {
    return await request({ method: 'post', url: `/ai/workflow/run/stop?id=` + id })
  },
  // 提交人工确认
  confirmWorkflowRun: async(data) => {
    return await request({ method: 'post', url: `/ai/workflow/run/confirm`, data })
  },
  // 获得运行（含节点摘要），运行中按 1 秒轮询
  getWorkflowRun: async(id) => {
    return await request({ method: 'get', url: `/ai/workflow/run/get?id=` + id })
  },
  // 获得本次运行使用的图（JSON 字符串）
  getWorkflowRunGraph: async(id) => {
    return await request({ method: 'get', url: `/ai/workflow/run/get-graph?id=` + id })
  },
  // 获得节点运行的输入输出快照；循环体内的节点按轮次获取
  getWorkflowRunNode: async(runId, nodeKey, iterationIndex) => {
    return await request({
      method: 'get',
      url: `/ai/workflow/run/get-node`,
      params: {
        runId,
        nodeKey,
        iterationIndex
      }
    })
  },
  // 获得运行记录分页
  getWorkflowRunPage: async(params) => {
    return await request({ method: 'get', url: `/ai/workflow/run/page`, params })
  }
}
