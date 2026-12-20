import request from '@/utils/request'

// UReport2 设计器、预览页使用登录租户，列表和删除保持一致
export function getUReportFilePage(params) {
  return request({ method: 'get', url: '/report/ureport2/file/page', params, isVisitTenant: false })
}

export function deleteUReportFile(id) {
  return request({
    method: 'delete',
    url: '/report/ureport2/file/delete',
    params: { id },
    isVisitTenant: false
  })
}
