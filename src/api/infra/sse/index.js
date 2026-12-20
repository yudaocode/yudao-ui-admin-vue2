import request from '@/utils/request'

// 查询实时推送配置
export function getSseConfig() {
  return request({ url: '/infra/sse/get-config', method: 'get' })
}

// 发送演示事件
export function sendSseDemo(data) {
  return request({ url: '/infra/sse/send-demo', method: 'post', data })
}

// SSE 服务不带 /admin-api 前缀
export function closeSseConnection(connectionId, path) {
  return request({
    baseURL: process.env.VUE_APP_BASE_API,
    url: path + '/close',
    method: 'post',
    params: { connectionId }
  })
}
