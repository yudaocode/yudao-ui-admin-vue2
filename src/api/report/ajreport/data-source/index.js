import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'
import request from '@/utils/request'

export const DataSourceApi = {
  getDataSourceTypeList() {
    return request({ method: 'get', url: '/report/aj/data-source/type-list' })
  },
  getSimpleDataSourceList() {
    return request({ method: 'get', url: '/report/aj/data-source/simple-list' })
  },
  testDataSourceConnection(data) {
    return request({
      method: 'post',
      url: '/report/aj/data-source/test-connection',
      data,
      timeout: AJ_DATA_REQUEST_TIMEOUT
    })
  },
  getDataSourcePage(params) {
    return request({ url: '/report/aj/data-source/page', method: 'get', params })
  },
  getDataSource(id) {
    return request({ url: '/report/aj/data-source/get?id=' + id, method: 'get' })
  },
  createDataSource(data) {
    return request({ url: '/report/aj/data-source/create', method: 'post', data })
  },
  updateDataSource(data) {
    return request({ url: '/report/aj/data-source/update', method: 'put', data })
  },
  deleteDataSource(id) {
    return request({ url: '/report/aj/data-source/delete?id=' + id, method: 'delete' })
  },
  deleteDataSourceList(ids) {
    return request({
      url: '/report/aj/data-source/delete-list',
      method: 'delete',
      params: { ids: ids.join(',') }
    })
  }
}
