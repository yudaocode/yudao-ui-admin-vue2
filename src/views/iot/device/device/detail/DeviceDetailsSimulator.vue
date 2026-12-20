<template>
  <div class="iot-vue2-root">

    <div class="iot-content-wrap">
      <el-row :gutter="20">
        <!-- 左侧指令调试区域 -->
        <el-col :span="12">
          <el-tabs
            v-model="activeTab"
            type="border-card"
          >
            <!-- 上行指令调试 -->
            <el-tab-pane
              label="上行指令调试"
              name="upstream"
            >
              <el-tabs
                v-if="activeTab === 'upstream'"
                v-model="upstreamTab"
              >
                <!-- 属性上报 -->
                <el-tab-pane
                  label="属性上报"
                  :name="IotDeviceMessageMethodEnum.PROPERTY_POST.method"
                >
                  <div class="iot-content-wrap">
                    <el-table
                      :data="propertyList"
                      :show-overflow-tooltip="true"
                      :stripe="true"
                    >
                      <el-table-column
                        fixed="left"
                        align="center"
                        label="功能名称"
                        prop="name"
                        width="120"
                      />
                      <el-table-column
                        fixed="left"
                        align="center"
                        label="标识符"
                        prop="identifier"
                        width="120"
                      />
                      <el-table-column
                        align="center"
                        label="数据类型"
                        width="100"
                      >
                        <template #default="{ row }">
                          {{ row.property?.dataType ?? '-' }}
                        </template>
                      </el-table-column>
                      <el-table-column
                        align="left"
                        label="数据定义"
                        min-width="200"
                      >
                        <template #default="{ row }">
                          <DataDefinition :data="row" />
                        </template>
                      </el-table-column>
                      <el-table-column
                        fixed="right"
                        align="center"
                        label="值"
                        width="150"
                      >
                        <template #default="scope">
                          <el-input
                            :value="getFormValue(scope.row.identifier)"
                            placeholder="输入值"
                            size="small"
                            @input="setFormValue(scope.row.identifier, $event)"
                          />
                        </template>
                      </el-table-column>
                    </el-table>
                    <div class="flex justify-between items-center mt-4">
                      <span class="text-sm text-gray-600">
                        设置属性值后，点击「发送属性上报」按钮
                      </span>
                      <el-button
                        type="primary"
                        @click="handlePropertyPost"
                      >发送属性上报</el-button>
                    </div>
                  </div>
                </el-tab-pane>

                <!-- 事件上报 -->
                <el-tab-pane
                  label="事件上报"
                  :name="IotDeviceMessageMethodEnum.EVENT_POST.method"
                >
                  <div class="iot-content-wrap">
                    <el-table
                      :data="eventList"
                      :show-overflow-tooltip="true"
                      :stripe="true"
                    >
                      <el-table-column
                        fixed="left"
                        align="center"
                        label="功能名称"
                        prop="name"
                        width="120"
                      />
                      <el-table-column
                        fixed="left"
                        align="center"
                        label="标识符"
                        prop="identifier"
                        width="120"
                      />
                      <el-table-column
                        align="center"
                        label="数据类型"
                        width="100"
                      >
                        <template #default="{ row }">
                          {{ row.event?.dataType ?? '-' }}
                        </template>
                      </el-table-column>
                      <el-table-column
                        align="left"
                        label="数据定义"
                        min-width="200"
                      >
                        <template #default="{ row }">
                          <DataDefinition :data="row" />
                        </template>
                      </el-table-column>
                      <el-table-column
                        align="center"
                        label="值"
                        width="200"
                      >
                        <template #default="scope">
                          <el-input
                            :value="getFormValue(scope.row.identifier)"
                            type="textarea"
                            :rows="3"
                            placeholder="输入事件参数（JSON格式）"
                            size="small"
                            @input="setFormValue(scope.row.identifier, $event)"
                          />
                        </template>
                      </el-table-column>
                      <el-table-column
                        fixed="right"
                        align="center"
                        label="操作"
                        width="100"
                      >
                        <template #default="scope">
                          <el-button
                            type="primary"
                            size="small"
                            @click="handleEventPost(scope.row)"
                          >
                            上报事件
                          </el-button>
                        </template>
                      </el-table-column>
                    </el-table>
                  </div>
                </el-tab-pane>

                <!-- 状态变更 -->
                <el-tab-pane
                  label="状态变更"
                  :name="IotDeviceMessageMethodEnum.STATE_UPDATE.method"
                >
                  <div class="iot-content-wrap">
                    <div class="flex gap-4">
                      <el-button
                        type="primary"
                        @click="handleDeviceState(DeviceStateEnum.ONLINE)"
                      >
                        设备上线
                      </el-button>
                      <el-button
                        type="danger"
                        @click="handleDeviceState(DeviceStateEnum.OFFLINE)"
                      >
                        设备下线
                      </el-button>
                    </div>
                  </div>
                </el-tab-pane>
              </el-tabs>
            </el-tab-pane>

            <!-- 下行指令调试 -->
            <el-tab-pane
              label="下行指令调试"
              name="downstream"
            >
              <el-tabs
                v-if="activeTab === 'downstream'"
                v-model="downstreamTab"
              >
                <!-- 属性调试 -->
                <el-tab-pane
                  label="属性设置"
                  :name="IotDeviceMessageMethodEnum.PROPERTY_SET.method"
                >
                  <div class="iot-content-wrap">
                    <el-table
                      :data="propertyList"
                      :show-overflow-tooltip="true"
                      :stripe="true"
                    >
                      <el-table-column
                        fixed="left"
                        align="center"
                        label="功能名称"
                        prop="name"
                        width="120"
                      />
                      <el-table-column
                        fixed="left"
                        align="center"
                        label="标识符"
                        prop="identifier"
                        width="120"
                      />
                      <el-table-column
                        align="center"
                        label="数据类型"
                        width="100"
                      >
                        <template #default="{ row }">
                          {{ row.property?.dataType ?? '-' }}
                        </template>
                      </el-table-column>
                      <el-table-column
                        align="left"
                        label="数据定义"
                        min-width="200"
                      >
                        <template #default="{ row }">
                          <DataDefinition :data="row" />
                        </template>
                      </el-table-column>
                      <el-table-column
                        fixed="right"
                        align="center"
                        label="值"
                        width="150"
                      >
                        <template #default="scope">
                          <el-input
                            :value="getFormValue(scope.row.identifier)"
                            placeholder="输入值"
                            size="small"
                            @input="setFormValue(scope.row.identifier, $event)"
                          />
                        </template>
                      </el-table-column>
                    </el-table>
                    <div class="flex justify-between items-center mt-4">
                      <span class="text-sm text-gray-600">
                        设置属性值后，点击「发送属性设置」按钮
                      </span>
                      <el-button
                        type="primary"
                        @click="handlePropertySet"
                      >发送属性设置</el-button>
                    </div>
                  </div>
                </el-tab-pane>

                <!-- 服务调用 -->
                <el-tab-pane
                  label="设备服务调用"
                  :name="IotDeviceMessageMethodEnum.SERVICE_INVOKE.method"
                >
                  <div class="iot-content-wrap">
                    <el-table
                      :data="serviceList"
                      :show-overflow-tooltip="true"
                      :stripe="true"
                    >
                      <el-table-column
                        fixed="left"
                        align="center"
                        label="服务名称"
                        prop="name"
                        width="120"
                      />
                      <el-table-column
                        fixed="left"
                        align="center"
                        label="标识符"
                        prop="identifier"
                        width="120"
                      />
                      <el-table-column
                        align="left"
                        label="输入参数"
                        min-width="200"
                      >
                        <template #default="{ row }">
                          <DataDefinition :data="row" />
                        </template>
                      </el-table-column>
                      <el-table-column
                        align="center"
                        label="参数值"
                        width="200"
                      >
                        <template #default="scope">
                          <el-input
                            :value="getFormValue(scope.row.identifier)"
                            type="textarea"
                            :rows="3"
                            placeholder="输入服务参数（JSON格式）"
                            size="small"
                            @input="setFormValue(scope.row.identifier, $event)"
                          />
                        </template>
                      </el-table-column>
                      <el-table-column
                        fixed="right"
                        align="center"
                        label="操作"
                        width="100"
                      >
                        <template #default="scope">
                          <el-button
                            type="primary"
                            size="small"
                            @click="handleServiceInvoke(scope.row)"
                          >
                            服务调用
                          </el-button>
                        </template>
                      </el-table-column>
                    </el-table>
                  </div>
                </el-tab-pane>
              </el-tabs>
            </el-tab-pane>
            <!-- 透传下发 -->
            <el-tab-pane
              v-if="canRawSend"
              label="透传下发"
              name="raw"
            >
              <div>
                <el-alert
                  v-if="!rawSupported"
                  title="HTTP / CoAP / OPC UA 协议的产品不支持透传下发"
                  type="info"
                  show-icon
                  :closable="false"
                  class="mb-4"
                />
                <el-form label-width="90px">
                  <el-form-item label="载荷 HEX">
                    <el-input
                      v-model="rawPayloadHex"
                      type="textarea"
                      :rows="4"
                      :disabled="!rawSupported"
                      :placeholder="isModbusProduct ? '例如：03 00 00 00 02' : '例如：AA 01 00 DC'"
                    />
                  </el-form-item>
                </el-form>
                <div class="flex justify-between items-center mt-4">
                  <span class="text-sm text-gray-600">
                    <template v-if="isModbusProduct">
                      填写 Modbus PDU（功能码 + 数据，不含从站地址、CRC、MBAP），5~253 字节
                    </template>
                    <template v-else>原样发送给设备，1~4096 字节</template>
                  </span>
                  <el-button
                    type="primary"
                    :disabled="!rawSupported"
                    :loading="rawSending"
                    @click="handleRawPush"
                  >
                    发送
                  </el-button>
                </div>
                <div class="text-xs text-gray-500 mt-2">
                  将真实发送给设备。不提供透传上报的模拟，验证脚本请使用产品详情的「数据解析」调试
                </div>
              </div>
            </el-tab-pane>
          </el-tabs>
        </el-col>

        <!-- 右侧设备日志区域 -->
        <el-col :span="12">
          <div class="iot-content-wrap">
            <DeviceDetailsMessage
              ref="deviceMessageRef"
              :device-id="device.id"
            />
          </div>
        </el-col>
      </el-row>
    </div>

  </div>
</template>
<script>
import '@/views/iot/styles/vue2.css'
import { createIotMessage } from '@/views/iot/utils/ui'
import { ref, computed } from 'vue'
import { defineComponent as _defineComponent } from 'vue'
import { checkPermi } from '@/utils/permission'
import { ProtocolTypeEnum } from '@/api/iot/product/product'
import {
  parseHex, bytesToBase64, MODBUS_PDU_MIN_BYTES, MODBUS_PDU_MAX_BYTES, RAW_PAYLOAD_MAX_BYTES,
  MODBUS_WRITE_FUNCTION_CODES
} from '@/views/iot/utils/message'
import { DeviceApi } from '@/api/iot/device/device'
import DeviceDetailsMessage from './DeviceDetailsMessage.vue'
import { DataDefinition } from '@/views/iot/thingmodel/components'
import { DeviceStateEnum, IotDeviceMessageMethodEnum, IoTThingModelTypeEnum } from '@/views/iot/utils/constants'
const deviceMessageRefreshDelay = 2000 // 延迟 N 秒，保证模拟上行的消息被处理
// 表单数据：存储用户输入的模拟值
export default /* @__PURE__*/ _defineComponent({
  __name: 'DeviceDetailsSimulator',
  components: {
    DataDefinition,
    DeviceDetailsMessage
  },
  props: {
    product: { type: null, required: true },
    device: { type: null, required: true },
    thingModelList: { type: Array, required: true }
  },
  setup(__props, { expose: __expose }) {
    __expose()
    const props = __props
    const message = createIotMessage() // 消息弹窗
    const activeTab = ref('upstream') // 上行upstream、下行downstream
    const upstreamTab = ref(IotDeviceMessageMethodEnum.PROPERTY_POST.method) // 上行子标签
    const downstreamTab = ref(IotDeviceMessageMethodEnum.PROPERTY_SET.method) // 下行子标签
    const deviceMessageRef = ref() // 设备消息组件引用
    const formData = ref({})
    // 根据类型过滤物模型数据
    const getFilteredThingModelList = (type) => {
      return props.thingModelList.filter((item) => item.type === type)
    }
    const propertyList = computed(() => getFilteredThingModelList(IoTThingModelTypeEnum.PROPERTY))
    const eventList = computed(() => getFilteredThingModelList(IoTThingModelTypeEnum.EVENT))
    const serviceList = computed(() => getFilteredThingModelList(IoTThingModelTypeEnum.SERVICE))
    /** 获取表单值的辅助函数 */
    const getFormValue = (identifier) => {
      if (!identifier) { return '' }
      return formData.value[String(identifier)] || ''
    }
    /** 设置表单值的辅助函数 */
    const setFormValue = (identifier, value) => {
      if (!identifier) { return }
      formData.value[String(identifier)] = value
    }
    /** 模拟属性上报 */
    const handlePropertyPost = async() => {
      const data = {}
      propertyList.value.forEach((item) => {
        const value = getFormValue(item.identifier)
        if (value && item.identifier) {
          data[String(item.identifier)] = value
        }
      })
      if (Object.keys(data).length === 0) {
        message.warning('请至少设置一个属性值')
        return
      }
      try {
        (await DeviceApi.sendDeviceMessage({
          deviceId: props.device.id,
          method: IotDeviceMessageMethodEnum.PROPERTY_POST.method,
          params: data
        })).data
        message.success('属性上报成功')
        deviceMessageRef.value.refresh(deviceMessageRefreshDelay)
      } catch (error) {
        message.error('属性上报失败')
      }
    }
    /** 模拟事件上报 */
    const handleEventPost = async(eventItem) => {
      const value = getFormValue(eventItem.identifier)
      if (!value) {
        message.warning('请输入事件参数')
        return
      }
      let eventParams
      try {
        eventParams = JSON.parse(value)
      } catch {
        message.error('事件参数格式不正确，请输入有效的JSON格式')
        return
      }
      try {
        (await DeviceApi.sendDeviceMessage({
          deviceId: props.device.id,
          method: IotDeviceMessageMethodEnum.EVENT_POST.method,
          params: {
            identifier: String(eventItem.identifier),
            value: eventParams,
            time: Date.now()
          }
        })).data
        message.success(`事件【${String(eventItem.name)}】上报成功`)
        deviceMessageRef.value.refresh(deviceMessageRefreshDelay)
      } catch (error) {
        message.error(`事件【${String(eventItem.name)}】上报失败`)
      }
    }
    /** 模拟设备状态 */
    const handleDeviceState = async(state) => {
      try {
        (await DeviceApi.sendDeviceMessage({
          deviceId: props.device.id,
          method: IotDeviceMessageMethodEnum.STATE_UPDATE.method,
          params: {
            state: state
          }
        })).data
        message.success(`设备${state === DeviceStateEnum.ONLINE ? '上线' : '下线'}成功`)
        deviceMessageRef.value.refresh(deviceMessageRefreshDelay)
      } catch (error) {
        message.error(`设备${state === DeviceStateEnum.ONLINE ? '上线' : '下线'}失败`)
      }
    }
    /** 模拟属性设置 */
    const handlePropertySet = async() => {
      const data = {}
      propertyList.value.forEach((item) => {
        const value = getFormValue(item.identifier)
        if (value && item.identifier) {
          data[String(item.identifier)] = value
        }
      })
      if (Object.keys(data).length === 0) {
        message.warning('请至少设置一个属性值')
        return
      }
      try {
        (await DeviceApi.sendDeviceMessage({
          deviceId: props.device.id,
          method: IotDeviceMessageMethodEnum.PROPERTY_SET.method,
          params: data
        })).data
        message.success('属性设置成功')
        deviceMessageRef.value.refresh(deviceMessageRefreshDelay)
      } catch (error) {
        message.error('属性设置失败')
      }
    }
    /** 模拟服务调用 */
    const handleServiceInvoke = async(serviceItem) => {
      const value = getFormValue(serviceItem.identifier)
      if (!value) {
        message.warning('请输入服务参数')
        return
      }
      let serviceParams
      try {
        serviceParams = JSON.parse(value)
      } catch {
        message.error('服务参数格式不正确，请输入有效的JSON格式')
        return
      }
      try {
        (await DeviceApi.sendDeviceMessage({
          deviceId: props.device.id,
          method: IotDeviceMessageMethodEnum.SERVICE_INVOKE.method,
          params: {
            identifier: String(serviceItem.identifier),
            inputParams: serviceParams
          }
        })).data
        message.success(`服务【${String(serviceItem.name)}】调用成功`)
        deviceMessageRef.value.refresh(deviceMessageRefreshDelay)
      } catch (error) {
        message.error(`服务【${String(serviceItem.name)}】调用失败`)
      }
    }
    // ========== 透传下发 ==========

    const canRawSend =
      checkPermi(['iot:device:message-send']) && checkPermi(['iot:device:message-raw-send']) // 是否有透传下发权限：需要同时拥有消息发送、透传下发权限
    const rawPayloadHex = ref('')
    const rawSending = ref(false)

    const isModbusProduct = computed(() =>
      [ProtocolTypeEnum.MODBUS_TCP_CLIENT, ProtocolTypeEnum.MODBUS_TCP_SERVER].includes(
        props.product.protocolType
      )
    ) // 是否为 Modbus 产品：载荷为 Modbus PDU

    /** 是否支持透传下发：HTTP、CoAP 不支持；OPC UA 一期只读，也不支持 */
    const rawSupported = computed(
      () =>
        ![ProtocolTypeEnum.HTTP, ProtocolTypeEnum.COAP, ProtocolTypeEnum.OPC_UA_CLIENT].includes(
          props.product.protocolType
        )
    )

    /** 透传下发：确认后真实发送给设备；Modbus 写操作额外确认功能码和地址 */
    async function handleRawPush() {
      if (!canRawSend || !rawSupported.value || rawSending.value) return
      // 1. 校验载荷
      const bytes = parseHex(rawPayloadHex.value)
      if (!bytes) {
        message.warning('请输入合法的 HEX（偶数位十六进制字符，允许空格）')
        return
      }
      const minBytes = isModbusProduct.value ? MODBUS_PDU_MIN_BYTES : 1
      const maxBytes = isModbusProduct.value ? MODBUS_PDU_MAX_BYTES : RAW_PAYLOAD_MAX_BYTES
      if (bytes.length < minBytes || bytes.length > maxBytes) {
        message.warning(`载荷需为 ${minBytes}~${maxBytes} 字节，当前 ${bytes.length} 字节`)
        return
      }

      // 2. 二次确认
      try {
        await message.confirm(`将真实发送给设备（${bytes.length} 字节），确认发送？`)
        const writeName = isModbusProduct.value ? MODBUS_WRITE_FUNCTION_CODES[bytes[0]] : undefined
        if (writeName) {
          const functionCode = bytes[0].toString(16).toUpperCase().padStart(2, '0')
          const address = (bytes[1] << 8) | bytes[2]
          const addressHex = address.toString(16).toUpperCase().padStart(4, '0')
          await message.confirm(
            `这是 Modbus 写操作：功能码 0x${functionCode}（${writeName}），地址 ${address}（0x${addressHex}）。确认写入设备？`,
            '写操作确认'
          )
        }
      } catch (error) {
        if (error === 'cancel' || error === 'close') return
        throw error
      }
      // 3. 发送
      rawSending.value = true
      try {
        await DeviceApi.sendDeviceMessage({
          deviceId: props.device.id,
          method: IotDeviceMessageMethodEnum.RAW_PUSH.method,
          params: { payload: bytesToBase64(bytes) }
        })
        message.success('透传下发成功')
        deviceMessageRef.value?.refresh(deviceMessageRefreshDelay)
      } finally {
        rawSending.value = false
      }
    }
    const __returned__ = { canRawSend, rawPayloadHex, rawSending, rawSupported, isModbusProduct, handleRawPush, props, message, activeTab, upstreamTab, downstreamTab, deviceMessageRef, deviceMessageRefreshDelay, formData, getFilteredThingModelList, propertyList, eventList, serviceList, getFormValue, setFormValue, handlePropertyPost, handleEventPost, handleDeviceState, handlePropertySet, handleServiceInvoke, DeviceDetailsMessage, get DataDefinition() { return DataDefinition }, get DeviceStateEnum() { return DeviceStateEnum }, get IotDeviceMessageMethodEnum() { return IotDeviceMessageMethodEnum } }
    Object.defineProperty(__returned__, '__isScriptSetup', { enumerable: false, value: true })
    return __returned__
  }
})

</script>
