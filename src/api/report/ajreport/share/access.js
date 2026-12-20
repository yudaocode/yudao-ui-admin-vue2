import axios from 'axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

// 匿名客户端独立于后台登录、刷新令牌及租户拦截器。
const client = axios.create({
  baseURL: process.env.VUE_APP_BASE_API + '/admin-api/report/aj/share-access/',
  timeout: AJ_DATA_REQUEST_TIMEOUT,
  withCredentials: false
})

export async function shareRequest(url, token, data, params) {
  const file = ['document-export', 'document-print'].includes(url)
  const response = await client
    .request({
      url,
      method: ['print', 'dashboard', 'get', 'document'].includes(url) ? 'get' : 'post',
      data,
      params,
      responseType: file ? 'blob' : 'json',
      headers: token ? { 'Aj-Share-Token': token } : {}
    })
    .catch(async(error) => {
      if (!error.response) {
        error.message = '网络异常，请稍后重试'
        throw error
      }
      let body = error.response.data
      if (body instanceof Blob) {
        try {
          body = JSON.parse(await body.text())
        } catch {
          body = null
        }
      }
      error.message = body?.msg || (error.response.status === 401 ? '分享链接已失效' : '读取分享内容失败')
      error.code = body?.code ?? error.response.status
      throw error
    })
  let body = response.data
  if (file) {
    if (body.type && !body.type.includes('json')) return body
    try {
      body = JSON.parse(await body.text())
    } catch {
      if (!body.type) return body
      throw new Error('读取报表失败')
    }
  }
  if (!body || ![0, 200].includes(body.code)) {
    const error = new Error((body && body.msg) || '分享链接已失效')
    error.code = body && body.code
    throw error
  }
  return body
}
