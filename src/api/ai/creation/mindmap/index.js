import { getTenantEnable } from '@/utils/ruoyi'
import request from '@/utils/request'
import { getAccessToken, getTenantId, getVisitTenantId } from '@/utils/auth'

function getStreamHeaders() {
  const headers = { 'Content-Type': 'application/json' }
  const token = getAccessToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (getTenantEnable() && getTenantId()) headers['tenant-id'] = getTenantId()
  if (getTenantEnable() && token && getVisitTenantId()) headers['visit-tenant-id'] = getVisitTenantId()
  return headers
}

function parseEventBlock(block) {
  const data = block
    .split(/\r?\n/)
    .filter((line) => line.indexOf('data:') === 0)
    .map((line) => line.slice(5).trim())
    .join('\n')
  return { data }
}

async function generateMindMap({ data, onMessage, onClose, onError, ctrl }) {
  let reader
  const controller = ctrl || new AbortController()
  try {
    const baseUrl = (process.env.VUE_APP_BASE_API || '').replace(/\/$/, '')
    const url = `${baseUrl}/admin-api/ai/mind-map/generate-stream`
    const response = await fetch(url, {
      method: 'POST',
      headers: getStreamHeaders(),
      body: JSON.stringify(data),
      signal: controller.signal
    })
    if (
      !response.ok ||
      !response.body ||
      !/^text\/event-stream/i.test(response.headers.get('content-type') || '')
    ) {
      const body = await response.json().catch(() => null)
      throw new Error(body?.msg || '生成失败，HTTP ' + response.status)
    }
    reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let done = false
    while (!done) {
      const chunk = await reader.read()
      buffer = (buffer + decoder.decode(chunk.value || new Uint8Array(), { stream: !chunk.done })).replace(
        /\r\n/g,
        '\n'
      )
      let index = buffer.indexOf('\n\n')
      while (index !== -1) {
        const block = buffer.slice(0, index)
        buffer = buffer.slice(index + 2)
        if (block && onMessage) onMessage(parseEventBlock(block))
        index = buffer.indexOf('\n\n')
      }
      done = chunk.done
    }
    if (buffer.trim() && onMessage) onMessage(parseEventBlock(buffer))
    if (onClose) onClose()
  } catch (error) {
    if (!controller.signal.aborted && onError) onError(error)
    if (!controller.signal.aborted) throw error
  } finally {
    if (reader) await reader.cancel().catch(() => {})
  }
}

export const MindMapApi = {
  getMindMapPage: (params) => request({ method: 'get', url: '/ai/mind-map/page', params }),
  deleteMindMap: (id) => request({ method: 'delete', url: `/ai/mind-map/delete?id=${id}` }),
  generateMindMap
}
