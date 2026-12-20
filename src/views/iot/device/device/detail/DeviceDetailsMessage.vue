<template>
  <div class="iot-vue2-root">

    <div class="iot-content-wrap">
      <!-- 搜索区域 -->
      <el-form
        :model="queryParams"
        inline
      >
        <el-form-item>
          <el-select
            v-model="queryParams.method"
            placeholder="所有方法"
            class="!w-160px"
            clearable
          >
            <el-option
              v-for="item in methodOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-select
            v-model="queryParams.upstream"
            placeholder="上行/下行"
            class="!w-160px"
            clearable
          >
            <el-option
              label="上行"
              value="true"
            />
            <el-option
              label="下行"
              value="false"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            @click="handleQuery"
          >
            <Icon
              icon="ep:search"
              class="mr-5px"
            /> 搜索
          </el-button>
          <el-switch
            v-model="autoRefresh"
            size="large"
            :width="80"
            class="ml-20px"
            inline-prompt
            active-text="定时刷新"
            inactive-text="定时刷新"
            :style="{ '--el-switch-on-color': '#13ce66' }"
          />
        </el-form-item>
        <el-form-item>
          <el-radio-group
            v-model="rawFilter"
            size="small"
            @change="handleQuery"
          >
            <el-radio-button label="all">全部</el-radio-button>
            <el-radio-button label="withRaw">有原始帧</el-radio-button>
            <el-radio-button label="withoutRaw">无原始帧</el-radio-button>
          </el-radio-group>
        </el-form-item>
      </el-form>

      <!-- 消息列表 -->
      <el-table
        v-loading="loading"
        :data="list"
        :stripe="true"
        class="whitespace-nowrap"
      >
        <el-table-column
          label="时间"
          align="center"
          prop="ts"
          width="180"
        >
          <template #default="scope">
            {{ formatDate(scope.row.ts) }}
          </template>
        </el-table-column>
        <el-table-column
          label="上行/下行"
          align="center"
          prop="upstream"
          width="140"
        >
          <template #default="scope">
            <el-tag :type="scope.row.upstream ? 'primary' : 'success'">
              {{ scope.row.upstream ? '上行' : '下行' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          label="是否回复"
          align="center"
          prop="reply"
          width="140"
        >
          <template #default="scope">
            <dict-tag
              :type="DICT_TYPE.INFRA_BOOLEAN_STRING"
              :value="scope.row.reply"
            />
          </template>
        </el-table-column>
        <el-table-column
          label="请求编号"
          align="center"
          prop="requestId"
          width="300"
        />
        <el-table-column
          label="请求方法"
          align="center"
          prop="method"
          width="140"
        >
          <template #default="scope">
            {{ methodOptions.find((item) => item.value === scope.row.method)?.label }}
          </template>
        </el-table-column>
        <el-table-column
          label="请求/响应数据"
          align="center"
          prop="params"
          :show-overflow-tooltip="true"
        >
          <template #default="scope">
            <span v-if="scope.row.reply">
              {{ `{"code":${scope.row.code},"msg":"${scope.row.msg}","data":${scope.row.data}\}` }}
            </span>
            <span v-else>{{ scope.row.params }}</span>
          </template>
        </el-table-column>
        <el-table-column
          label="原始帧（HEX）"
          align="center"
          prop="raw"
          width="260"
        >
          <template slot-scope="{ row }">
            <div
              v-if="row.raw"
              style="display: flex; align-items: center"
            >
              <code
                :title="formatRaw(row.raw)"
                style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap"
              >
                {{ formatRaw(row.raw) }}
              </code>
              <el-button
                type="text"
                icon="el-icon-document-copy"
                title="复制"
                @click="copyRaw(row.raw)"
              />
            </div>
            <span v-else>-</span>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="mt-10px flex justify-end">
        <Pagination
          :total="total"
          :page.sync="queryParams.pageNo"
          :limit.sync="queryParams.pageSize"
          @pagination="getMessageList"
        />
      </div>
    </div>

  </div>
</template>
<script>
import '@/views/iot/styles/vue2.css'
import { base64ToHex } from '@/views/iot/utils/message'
import { useClipboard } from '@/views/iot/utils/composables'
import { createIotMessage } from '@/views/iot/utils/ui'
import IotIcon from '@/views/iot/components/IotIcon.vue'
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { defineComponent as _defineComponent } from 'vue'
import { DICT_TYPE } from '@/utils/dict'
import { DeviceApi } from '@/api/iot/device/device'
import { formatDate } from '@/utils/formatTime'
import { IotDeviceMessageMethodEnum } from '@/views/iot/utils/constants'
export default /* @__PURE__*/ _defineComponent({
  __name: 'DeviceDetailsMessage',
  components: {
    Icon: IotIcon
  },
  props: {
    deviceId: { type: [Number, String], required: true }
  },
  setup(__props, { expose: __expose }) {
    const props = __props
    const rawFilter = ref('all')
    const formatRaw = raw => base64ToHex(raw) ?? raw
    const copyRaw = async(raw) => {
      const message = createIotMessage()
      try {
        await useClipboard({ legacy: true }).copy(formatRaw(raw))
        message.success('复制成功')
      } catch {
        message.error('复制失败')
      }
    }
    // 查询参数
    const queryParams = reactive({
      deviceId: props.deviceId,
      method: undefined,
      upstream: undefined,
      raw: undefined,
      pageNo: 1,
      pageSize: 10
    })
    // 列表数据
    const loading = ref(false)
    const total = ref(0)
    const list = ref([])
    const autoRefresh = ref(false) // 自动刷新开关
    let autoRefreshTimer = null // 自动刷新定时器
    // 消息方法选项
    const methodOptions = computed(() => {
      return Object.values(IotDeviceMessageMethodEnum).map((item) => ({
        label: item.name,
        value: item.method
      }))
    })
    /** 查询消息列表 */
    const getMessageList = async() => {
      if (!props.deviceId) { return }
      loading.value = true
      try {
        queryParams.raw = rawFilter.value === 'all' ? undefined : rawFilter.value === 'withRaw'
        const data = (await DeviceApi.getDeviceMessagePage(queryParams)).data
        total.value = data.total
        list.value = data.list
      } finally {
        loading.value = false
      }
    }
    /** 搜索操作 */
    const handleQuery = () => {
      queryParams.pageNo = 1
      getMessageList()
    }
    /** 监听自动刷新 */
    watch(autoRefresh, (newValue) => {
      if (newValue) {
        autoRefreshTimer = setInterval(() => {
          getMessageList()
        }, 5000)
      } else {
        clearInterval(autoRefreshTimer)
        autoRefreshTimer = null
      }
    })
    /** 监听设备标识变化 */
    watch(() => props.deviceId, (newValue) => {
      if (newValue) {
        handleQuery()
      }
    })
    /** 组件卸载时清除定时器 */
    onBeforeUnmount(() => {
      if (autoRefreshTimer) {
        clearInterval(autoRefreshTimer)
        autoRefreshTimer = null
      }
    })
    /** 初始化 */
    onMounted(() => {
      if (props.deviceId) {
        getMessageList()
      }
    })
    /** 刷新消息列表 */
    const refresh = (delay = 0) => {
      if (delay > 0) {
        setTimeout(() => {
          handleQuery()
        }, delay)
      } else {
        handleQuery()
      }
    }
    /** 暴露方法给父组件 */
    __expose({
      refresh
    })
    const __returned__ = { rawFilter, formatRaw, copyRaw, Icon: IotIcon, props, queryParams, loading, total, list, autoRefresh, get autoRefreshTimer() { return autoRefreshTimer }, set autoRefreshTimer(v) { autoRefreshTimer = v }, methodOptions, getMessageList, handleQuery, refresh, get DICT_TYPE() { return DICT_TYPE }, get formatDate() { return formatDate } }
    Object.defineProperty(__returned__, '__isScriptSetup', { enumerable: false, value: true })
    return __returned__
  }
})

</script>
