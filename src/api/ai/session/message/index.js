import { getTenantEnable } from '@/utils/ruoyi'
import request from '@/utils/request'
import { getAccessToken, getTenantId, getVisitTenantId } from '@/utils/auth'

function streamHeaders() {
  const headers = { 'Content-Type': 'application/json' }
  const token = getAccessToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (getTenantEnable() && getTenantId()) headers['tenant-id'] = getTenantId()
  if (getTenantEnable() && token && getVisitTenantId()) headers['visit-tenant-id'] = getVisitTenantId()
  return headers
}

export const SessionMessageApi = {
  getSessionMessageList: (sessionId) =>
    request({ method: 'get', url: '/ai/session/message/list', params: { sessionId }}),
  getSessionMessageMyList: (sessionId) =>
    request({ method: 'get', url: '/ai/session/message/my-list', params: { sessionId }}),
  getSessionMessagePage: (params) => request({ method: 'get', url: '/ai/session/message/page', params }),
  stopSessionMessageMy: (messageId) =>
    request({ method: 'post', url: `/ai/session/message/stop-my?messageId=${messageId}` }),
  confirmSessionMessageTool: (data, silent = false) =>
    request({ method: 'post', url: '/ai/session/message/confirm-tool', data, silent }),
  answerSessionMessage: (data, silent = false) =>
    request({ method: 'post', url: '/ai/session/message/answer', data, silent }),
  async sendStream(data, controller, onEvent, resumeId, lastEventId) {
    const params = new URLSearchParams({ messageId: String(resumeId) })
    if (lastEventId) params.set('lastEventId', lastEventId)
    const path = resumeId ? 'resume-stream?' + params.toString() : 'send-stream'
    const response = await fetch(process.env.VUE_APP_BASE_API + '/admin-api/ai/session/message/' + path, {
      method: 'POST',
      headers: streamHeaders(),
      body: JSON.stringify(data),
      signal: controller.signal
    })
    if (
      !response.ok ||
      !response.body ||
      !/^text\/event-stream/i.test(response.headers.get('content-type') || '')
    ) {
      const result = await response.json().catch(() => null)
      const error = new Error(result?.msg || '会话响应异常')
      error.rejected = response.status < 500
      throw error
    }
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    try {
      while (!controller.signal.aborted) {
        const { done, value } = await reader.read()
        // 分块边界可能位于回车和换行之间，拼接后再处理
        buffer = (buffer + decoder.decode(value, { stream: !done })).replace(/\r\n/g, '\n')
        const blocks = buffer.split('\n\n')
        buffer = blocks.pop()
        if (done && buffer) blocks.push(buffer)
        for (const block of blocks) {
          const lines = block.split('\n')
          const eventLine = lines.find((line) => line.startsWith('event:'))
          if (!eventLine) continue
          const event = eventLine.slice(6).trim()
          const raw = lines
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trimStart())
            .join('\n')
          let payload = raw
          if (raw && !(event === 'stream' && /^\d+$/.test(raw))) {
            try {
              payload = JSON.parse(raw)
            } catch {
              payload = raw
            }
          }
          const id = lines.find((line) => line.startsWith('id:'))
          onEvent(event, payload, id && id.slice(3).trim())
        }
        if (done) break
      }
    } finally {
      await reader.cancel().catch(() => {})
    }
  }
}
