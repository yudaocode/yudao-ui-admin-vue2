import request from '@/utils/request'

/** 分享记录：任何接口都不返回分享码，只返回 passwordEnabled */
/** 分享分页查询条件 */
/** 创建分享请求 */
/** 创建分享响应 */
/** 分享延期请求 */
// 创建分享
export const createShare = async(data) => {
  return await request({ method: 'post', url: '/report/aj/share/create', data })
}

// 查询分享分页
export const getSharePage = async(params) => {
  return await request({ method: 'get', url: '/report/aj/share/page', params })
}

// 分享延期
export const delayShare = async(data) => {
  return await request({ method: 'put', url: '/report/aj/share/delay', data })
}

// 删除分享
export const deleteShare = async(id) => {
  return await request({ method: 'delete', url: '/report/aj/share/delete?id=' + id })
}

// 批量删除分享
export const deleteShareList = async(ids) => {
  return await request({
    method: 'delete',
    url: '/report/aj/share/delete-list',
    params: {
      ids: ids.join(',')
    }
  })
}

export const ShareApi = { createShare, getSharePage, delayShare, deleteShare, deleteShareList }
