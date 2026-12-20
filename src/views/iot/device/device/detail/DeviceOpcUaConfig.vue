<template>
  <div>
    <!-- 连接配置区域 -->
    <div class="iot-content-wrap">
      <div class="flex items-center justify-between mb-4">
        <span class="text-lg font-medium">连接配置</span>
        <el-button
          v-hasPermi="['iot:device:update']"
          type="primary"
          @click="handleEditConfig"
        >
          编辑
        </el-button>
      </div>

      <el-alert
        v-if="isUnsupportedConfig"
        title="当前配置不受支持：OPC UA Client 只支持用户名认证（非 None 安全策略 + SignAndEncrypt），网关会拒绝该设备，请编辑为用户名认证并填写凭据别名"
        type="warning"
        show-icon
        :closable="false"
        class="mb-4"
      />

      <!-- 详情展示 -->
      <el-descriptions
        :column="3"
        border
        direction="horizontal"
      >
        <el-descriptions-item
          label="端点地址"
          :span="3"
        >
          {{ opcUaConfig.endpointUrl }}
        </el-descriptions-item>
        <el-descriptions-item label="安全策略">
          {{ opcUaConfig.securityPolicy }}
        </el-descriptions-item>
        <el-descriptions-item label="安全模式">{{ opcUaConfig.securityMode }}</el-descriptions-item>
        <el-descriptions-item label="认证方式">
          {{ formatOption(OpcUaAuthTypeOptions, opcUaConfig.authType) }}
        </el-descriptions-item>
        <el-descriptions-item label="凭据别名">
          {{ opcUaConfig.credentialAlias }}
        </el-descriptions-item>
        <el-descriptions-item label="请求超时">
          {{ opcUaConfig.timeout ? `${opcUaConfig.timeout} ms` : '' }}
        </el-descriptions-item>
        <el-descriptions-item label="重试间隔">
          {{ opcUaConfig.retryInterval ? `${opcUaConfig.retryInterval} ms` : '' }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <dict-tag
            :type="DICT_TYPE.COMMON_STATUS"
            :value="opcUaConfig.status"
          />
        </el-descriptions-item>
      </el-descriptions>
    </div>

    <!-- 点位配置区域 -->
    <div class="iot-content-wrap mt10">
      <div class="flex items-center justify-between mb-4">
        <span class="text-lg font-medium">点位配置</span>
        <el-button
          v-hasPermi="['iot:device:update']"
          type="primary"
          @click="handlePointForm()"
        >
          <i class="el-icon-plus mr-1" />
          新增点位
        </el-button>
      </div>

      <!-- 搜索 -->
      <el-form
        :model="queryParams"
        :inline="true"
        class="-mb-15px"
      >
        <el-form-item
          label="NodeId"
          prop="nodeId"
        >
          <el-input
            v-model="queryParams.nodeId"
            placeholder="请输入 NodeId"
            clearable
            class="!w-200px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        <el-form-item
          label="采集方式"
          prop="collectMode"
        >
          <el-select
            v-model="queryParams.collectMode"
            placeholder="请选择采集方式"
            clearable
            class="!w-240px"
          >
            <el-option
              v-for="item in OpcUaCollectModeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button @click="handleQuery">
            <i class="el-icon-search mr-5px" />
            搜索
          </el-button>
          <el-button @click="handleReset">
            <i class="el-icon-refresh mr-5px" />
            重置
          </el-button>
        </el-form-item>
      </el-form>

      <!-- 点位列表 -->
      <el-table
        v-loading="pointLoading"
        :data="pointList"
        :stripe="true"
        :show-overflow-tooltip="true"
        class="mt-4"
      >
        <el-table-column
          label="属性名称"
          align="center"
          prop="name"
          min-width="120"
        >
          <template #default="scope">
            <span v-if="scope.row.thingModelValid">{{ scope.row.name }}</span>
            <el-tooltip
              v-else
              content="物模型属性已删除或不再是属性，网关会跳过该点位"
              placement="top"
            >
              <span class="text-red-500">物模型已失效</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column
          label="标识符"
          align="center"
          prop="identifier"
          min-width="120"
        >
          <template #default="scope">
            <el-tag
              v-if="scope.row.thingModelValid"
              size="small"
            >
              {{ scope.row.identifier }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          label="NodeId"
          align="left"
          prop="nodeId"
          min-width="260"
        >
          <template #default="scope">
            <!-- 告警图标放在前面：NodeId 过长省略时仍然可见 -->
            <el-tooltip
              v-if="isNamespaceIndexBased(scope.row.nodeId)"
              content="ns= 索引可能随服务端重启变化，建议改为 nsu= 写法"
              placement="top"
            >
              <i class="el-icon-warning mr-1 iot-text-warning" />
            </el-tooltip>
            <span class="font-mono">{{ scope.row.nodeId }}</span>
          </template>
        </el-table-column>
        <el-table-column
          label="采集方式"
          align="center"
          prop="collectMode"
          min-width="200"
        >
          <template #default="scope">
            {{ formatOption(OpcUaCollectModeOptions, scope.row.collectMode) }}
          </template>
        </el-table-column>
        <el-table-column
          label="采集间隔"
          align="center"
          prop="collectInterval"
          min-width="100"
        >
          <template #default="scope">{{ scope.row.collectInterval }} ms</template>
        </el-table-column>
        <el-table-column
          label="是否可写"
          align="center"
          prop="writable"
          min-width="90"
        >
          <template #default="scope">
            <el-tag :type="scope.row.writable ? 'success' : 'info'">
              {{ scope.row.writable ? '可写' : '只读' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          label="状态"
          align="center"
          prop="status"
          min-width="90"
        >
          <template #default="scope">
            <dict-tag
              :type="DICT_TYPE.COMMON_STATUS"
              :value="scope.row.status"
            />
          </template>
        </el-table-column>
        <el-table-column
          label="操作"
          align="center"
          fixed="right"
          width="120"
        >
          <template #default="scope">
            <el-button
              v-hasPermi="['iot:device:update']"
              type="text"
              @click="handlePointForm(scope.row.id)"
            >
              编辑
            </el-button>
            <el-button
              v-hasPermi="['iot:device:update']"
              type="text"
              class="iot-text-danger"
              @click="handleDeletePoint(scope.row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <Pagination
        :total="total"
        :page.sync="queryParams.pageNo"
        :limit.sync="queryParams.pageSize"
        @pagination="getPointPage"
      />
    </div>

    <!-- 连接配置弹窗 -->
    <DeviceOpcUaConfigForm
      ref="configFormRef"
      :device-id="device.id"
      @success="getOpcUaConfig"
    />

    <!-- 点位表单弹窗 -->
    <DeviceOpcUaPointForm
      ref="pointFormRef"
      :device-id="device.id"
      :thing-model-list="thingModelList"
      @success="getPointPage"
    />
  </div>
</template>
<script>
import { OpcUaAuthTypeOptions } from '@/views/iot/utils/constants'
import { OpcUaCollectModeOptions } from '@/views/iot/utils/constants'
import { DICT_TYPE } from '@/utils/dict'
import { getDeviceOpcUaConfig } from '@/api/iot/device/opcua/config'
import { deleteDeviceOpcUaPoint, getDeviceOpcUaPointPage } from '@/api/iot/device/opcua/point'
import { OpcUaAuthTypeEnum, OpcUaSecurityModeEnum } from '@/views/iot/utils/constants'
import DeviceOpcUaConfigForm from './DeviceOpcUaConfigForm.vue'
import DeviceOpcUaPointForm from './DeviceOpcUaPointForm.vue'
import { ref, computed, onMounted, reactive } from 'vue'
import { createIotMessage } from '@/views/iot/utils/ui'
export default {
  name: 'DeviceOpcUaConfig',
  components: { DeviceOpcUaConfigForm, DeviceOpcUaPointForm },
  props: { device: { type: Object, required: true }, thingModelList: { type: Array, required: true }},
  setup(props) {
    const message = createIotMessage()
    const opcUaConfig = ref({})
    const configFormRef = ref()
    /** 是否为不受支持的历史配置：匿名认证、None 安全策略或非 SignAndEncrypt 模式 */
    const isUnsupportedConfig = computed(
      () =>
        !!opcUaConfig.value.id &&
        (opcUaConfig.value.authType !== OpcUaAuthTypeEnum.USERNAME ||
          opcUaConfig.value.securityPolicy === 'None' ||
          opcUaConfig.value.securityMode !== OpcUaSecurityModeEnum.SIGN_AND_ENCRYPT)
    )
    const pointLoading = ref(false)
    const pointList = ref([])
    const total = ref(0)
    const queryParams = reactive({
      pageNo: 1,
      pageSize: 10,
      deviceId: props.device.id,
      nodeId: undefined,
      collectMode: undefined
    })
    const pointFormRef = ref()
    /** 格式化选项 */
    function formatOption(options, value) {
      if (value === undefined || value === null || value === '') {
        return '-'
      }
      const option = options.find((item) => item.value === value)
      return option ? option.label : value
    }
    /** 是否使用 ns= 索引写法 */
    function isNamespaceIndexBased(nodeId) {
      return !!nodeId && nodeId.startsWith('ns=')
    }
    /** 加载连接配置 */
    async function getOpcUaConfig() {
      opcUaConfig.value = (await getDeviceOpcUaConfig(props.device.id)).data || {}
    }
    /** 编辑连接配置 */
    function handleEditConfig() {
      configFormRef.value?.open(opcUaConfig.value)
    }
    /** 查询点位分页 */
    async function getPointPage() {
      pointLoading.value = true
      try {
        const data = (await getDeviceOpcUaPointPage(queryParams)).data
        pointList.value = data.list
        total.value = data.total
      } finally {
        pointLoading.value = false
      }
    }
    /** 搜索点位 */
    function handleQuery() {
      queryParams.pageNo = 1
      getPointPage()
    }
    /** 重置搜索条件 */
    function handleReset() {
      queryParams.nodeId = undefined
      queryParams.collectMode = undefined
      handleQuery()
    }
    /** 新增或编辑点位 */
    function handlePointForm(id) {
      pointFormRef.value?.open(id)
    }
    /** 删除点位 */
    async function handleDeletePoint(row) {
      try {
        await message.delConfirm('确定要删除点位【' + (row.name || row.nodeId) + '】吗？')
        // 发起删除
        await deleteDeviceOpcUaPoint(row.id)
        message.success('删除成功')
        // 刷新列表
        await getPointPage()
      } catch {
        // 取消删除或请求失败时保留当前列表
      }
    }
    /** 初始化 */
    onMounted(async() => {
      await getOpcUaConfig()
      await getPointPage()
    })
    return {
      opcUaConfig,
      configFormRef,
      isUnsupportedConfig,
      pointLoading,
      pointList,
      total,
      queryParams,
      pointFormRef,
      formatOption,
      isNamespaceIndexBased,
      getOpcUaConfig,
      handleEditConfig,
      getPointPage,
      handleQuery,
      handleReset,
      handlePointForm,
      handleDeletePoint,
      OpcUaAuthTypeOptions,
      DICT_TYPE,
      OpcUaCollectModeOptions
    }
  }
}
</script>
