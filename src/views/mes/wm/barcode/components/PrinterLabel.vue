<template>
  <span>
    <el-button
      type="text"
      @click="handlePrint"
    >{{ labelText }}</el-button>
    <!-- 每行一个打印按钮，首次点击后再挂载详情 -->
    <barcode-detail
      v-if="detailMounted"
      ref="detail"
    />
  </span>
</template>

<script>
import BarcodeDetail from './BarcodeDetail.vue'
import { BarcodeBizTypeEnum } from '@/views/mes/utils/constants'

export default {
  name: 'PrinterLabel',
  components: { BarcodeDetail },
  props: {
    bizId: { type: [Number, String], default: undefined },
    bizCode: { type: String, default: undefined },
    bizType: { type: [Number, String], default: undefined },
    labelText: { type: String, default: '标签打印' }
  },
  data() {
    return { detailMounted: false }
  },
  methods: {
    async handlePrint() {
      const type = typeof this.bizType === 'string' ? BarcodeBizTypeEnum[this.bizType] : this.bizType
      if (!this.bizId || !type) {
        this.$modal.msgWarning('缺少业务编号（如尚无批次），无法打印标签')
        return
      }
      this.detailMounted = true
      await this.$nextTick()
      this.$refs.detail.openByBusiness(this.bizId, type, this.bizCode)
    }
  }
}
</script>
