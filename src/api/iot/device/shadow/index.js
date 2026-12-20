import request from '@/utils/request'

/** 查询设备影子 */
export function getDeviceShadow(deviceId) {
  return request({ method: 'get', url: `/iot/device/shadow/get`, params: { deviceId }})
}

/** 更新设备影子期望状态 */
export function updateDeviceShadowDesired(data) {
  return request({ method: 'put', url: `/iot/device/shadow/update-desired`, data })
}

/** 更新设备影子开关状态 */
export function updateDeviceShadowStatus(data) {
  return request({ method: 'put', url: `/iot/device/shadow/update-status`, data })
}

/** 重置设备影子 */
export function resetDeviceShadow(deviceId) {
  return request({ method: 'delete', url: `/iot/device/shadow/reset`, params: { deviceId }})
}
