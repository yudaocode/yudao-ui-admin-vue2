import request from '@/utils/request'

/** 查询设备 OPC UA 点位配置分页 */
export function getDeviceOpcUaPointPage(params) {
  return request({ method: 'get', url: `/iot/device-opc-ua-point/page`, params })
}

/** 查询设备 OPC UA 点位配置 */
export function getDeviceOpcUaPoint(id) {
  return request({ method: 'get', url: `/iot/device-opc-ua-point/get?id=${id}` })
}

/** 新增设备 OPC UA 点位配置 */
export function createDeviceOpcUaPoint(data) {
  return request({ method: 'post', url: `/iot/device-opc-ua-point/create`, data })
}

/** 更新设备 OPC UA 点位配置 */
export function updateDeviceOpcUaPoint(data) {
  return request({ method: 'put', url: `/iot/device-opc-ua-point/update`, data })
}

/** 删除设备 OPC UA 点位配置 */
export function deleteDeviceOpcUaPoint(id) {
  return request({ method: 'delete', url: `/iot/device-opc-ua-point/delete?id=${id}` })
}
