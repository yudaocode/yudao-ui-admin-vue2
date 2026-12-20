import request from '@/utils/request'

// 获得公众号素材分页
export const getMaterialPage = (query) => {
  return request({
    url: '/mp/material/page',
    method: 'get',
    params: query
  })
}

// 删除公众号永久素材
export const deletePermanentMaterial = (id) => {
  return request({
    url: '/mp/material/delete-permanent?id=' + id,
    method: 'delete'
  })
}

// 上传图文正文图片，返回微信图片地址
export function uploadNewsImage(accountId, file) {
  const data = new FormData()
  data.append('accountId', accountId)
  data.append('file', file)
  return request({ url: '/mp/material/upload-news-image', method: 'post', data, headers: { 'Content-Type': 'multipart/form-data' }})
}
