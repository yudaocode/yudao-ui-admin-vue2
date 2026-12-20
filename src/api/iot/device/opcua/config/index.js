import request from '@/utils/request'

/** 查询设备 OPC UA 连接配置 */
export function getDeviceOpcUaConfig(deviceId) {
  return request({ method: 'get', url: `/iot/device-opc-ua-config/get`, params: { deviceId }})
}

/** 保存设备 OPC UA 连接配置 */
export function saveDeviceOpcUaConfig(data) {
  return request({ method: 'post', url: `/iot/device-opc-ua-config/save`, data })
}
