import request from '@/utils/request'
import { generateStream } from '../stream'

function generateWrite(options) {
  return generateStream('write/generate-stream', options)
}

export const WriteApi = {
  getWritePage: (params) => request({ method: 'get', url: '/ai/write/page', params }),
  deleteWrite: (id) => request({ method: 'delete', url: `/ai/write/delete?id=${id}` }),
  generateWrite
}
