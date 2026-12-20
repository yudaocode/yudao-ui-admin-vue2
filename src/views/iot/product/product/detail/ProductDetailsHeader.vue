<template>
  <div class="iot-vue2-root">

    <div>
      <div class="flex items-start justify-between">
        <div>
          <el-col>
            <el-row>
              <span class="text-xl font-bold">{{ product.name }}</span>
            </el-row>
          </el-col>
        </div>
        <div>
          <!-- 右上：按钮 -->
          <el-button
            v-hasPermi="['iot:product:update']"
            :disabled="product.status === ProductStatusEnum.PUBLISHED"
            @click="openForm('update', product.id)"
          >
            编辑
          </el-button>
          <el-button
            v-if="product.status === ProductStatusEnum.UNPUBLISHED"
            v-hasPermi="['iot:product:update']"
            type="primary"
            @click="confirmPublish(product.id)"
          >
            发布
          </el-button>
          <el-button
            v-if="product.status === ProductStatusEnum.PUBLISHED"
            v-hasPermi="['iot:product:update']"
            type="danger"
            @click="confirmUnpublish(product.id)"
          >
            撤销发布
          </el-button>
          <el-button
            v-hasPermi="['iot:product:update']"
            :disabled="!product.id"
            @click="confirmSyncPropertyTable"
          >同步物模型表结构</el-button>
        </div>
      </div>
    </div>
    <div class="iot-content-wrap">
      <el-descriptions
        :column="1"
        direction="horizontal"
      >
        <el-descriptions-item label="ProductKey">
          {{ product.productKey }}
          <el-button @click="copyToClipboard(product.productKey)">复制</el-button>
        </el-descriptions-item>
        <el-descriptions-item label="设备总数">
          <span class="ml-20px mr-10px">{{ product.deviceCount ?? '加载中...' }}</span>
          <el-button @click="goToDeviceList(product.id)">前往管理</el-button>
        </el-descriptions-item>
      </el-descriptions>
    </div>
    <!-- 表单弹窗：添加/修改 -->
    <ProductForm
      ref="formRef"
      @success="$emit('refresh')"
    />

  </div>
</template>
<script>
import '@/views/iot/styles/vue2.css'
import { createIotMessage } from '@/views/iot/utils/ui'
import { useIotI18n } from '@/views/iot/utils/ui'
import { useRouter } from '@/views/iot/utils/composables'
import { ref, unref } from 'vue'
import { defineComponent as _defineComponent } from 'vue'
import ProductForm from '@/views/iot/product/product/ProductForm.vue'
import { ProductApi } from '@/api/iot/product/product'
import { ProductStatusEnum } from '@/views/iot/utils/constants'
import { useClipboard } from '@/views/iot/utils/composables'
export default /* @__PURE__*/ _defineComponent({
  __name: 'ProductDetailsHeader',
  components: {
    ProductForm
  },
  props: {
    product: { type: null, required: true }
  },
  emits: ['refresh'],
  setup(__props, { expose: __expose, emit: __emit }) {
    __expose()
    const message = createIotMessage()
    const { t } = useIotI18n() // 国际化
    // 定义 Props
    /** 复制到剪贴板方法 */
    const copyToClipboard = async(text) => {
      const { copy, copied, isSupported } = useClipboard({ legacy: true, source: text })
      if (!isSupported) {
        message.error(t('common.copyError'))
        return
      }
      await copy()
      if (unref(copied)) {
        message.success(t('common.copySuccess'))
      }
    }
    /** 路由跳转到设备管理 */
    const { push } = useRouter()
    const goToDeviceList = (productId) => {
      push({ name: 'IoTDevice', query: { productId }})
    }
    /** 修改操作 */
    const emit = __emit // 定义 Emits
    const formRef = ref()
    const openForm = (type, id) => {
      formRef.value.open(type, id)
    }
    /** 发布操作 */
    const confirmPublish = async(id) => {
      try {
        (await ProductApi.updateProductStatus(id, ProductStatusEnum.PUBLISHED)).data
        message.success('发布成功')
        formRef.value.close() // 关闭弹框
        emit('refresh')
      } catch (error) {
        message.error('发布失败')
      }
    }
    /** 撤销发布操作 */
    const confirmUnpublish = async(id) => {
      try {
        (await ProductApi.updateProductStatus(id, ProductStatusEnum.UNPUBLISHED)).data
        message.success('撤销发布成功')
        formRef.value.close() // 关闭弹框
        emit('refresh')
      } catch (error) {
        message.error('撤销发布失败')
      }
    }
    const confirmSyncPropertyTable = async() => {
      const { id, name } = __props.product
      const confirmed = await message.confirm(`确认要同步产品「${name}」的物模型超级表结构吗？`).then(() => true, () => false)
      if (!confirmed) return
      await ProductApi.syncProductPropertyTable(id)
      message.success('同步成功')
    }
    const __returned__ = { confirmSyncPropertyTable, message, t, copyToClipboard, push, goToDeviceList, emit, formRef, openForm, confirmPublish, confirmUnpublish, ProductForm, get ProductStatusEnum() { return ProductStatusEnum } }
    Object.defineProperty(__returned__, '__isScriptSetup', { enumerable: false, value: true })
    return __returned__
  }
})

</script>
