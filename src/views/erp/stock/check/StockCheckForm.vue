<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="dialogVisible"
    width="1080px"
    append-to-body
    custom-class="stock-check-dialog"
  >
    <el-form
      ref="form"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      :disabled="disabled"
    >
      <el-row :gutter="20">
        <el-col :span="8">
          <el-form-item
            label="盘点单号"
            prop="no"
          >
            <el-input
              v-model="formData.no"
              disabled
              placeholder="保存时自动生成"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item
            label="盘点时间"
            prop="checkTime"
          >
            <el-date-picker
              v-model="formData.checkTime"
              type="date"
              value-format="timestamp"
              placeholder="选择盘点时间"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="16">
          <el-form-item
            label="备注"
            prop="remark"
          >
            <el-input
              v-model="formData.remark"
              type="textarea"
              :rows="1"
              placeholder="请输入备注"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item
            label="附件"
            prop="fileUrl"
          >
            <FileUpload
              v-model="formData.fileUrl"
              :is-show-tip="false"
              :limit="1"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <el-card
      shadow="never"
      class="item-card"
    >
      <el-tabs v-model="subTabsName">
        <el-tab-pane
          label="盘点产品清单"
          name="item"
        >
          <ExcelImportForm
            v-if="!disabled"
            v-hasPermi="['erp:stock-check:create']"
            detail
            title="库存盘点明细导入"
            template-file-name="库存盘点单明细导入模板.xls"
            :import-api="importStockCheckItem"
            :template-api="importStockCheckItemTemplate"
            @success="handleImportItems"
          />
          <StockCheckItemForm
            ref="itemForm"
            :items="formData.items"
            :disabled="disabled"
          />
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <div
      slot="footer"
      class="dialog-footer"
    >
      <el-button
        v-if="!disabled"
        type="primary"
        :loading="formLoading"
        @click="submitForm"
      >确 定</el-button>
      <el-button @click="cancel">取 消</el-button>
    </div>
  </el-dialog>
</template>

<script>
import ExcelImportForm from '@/components/ExcelImportForm'
import { importStockCheckItem, importStockCheckItemTemplate } from '@/api/erp/stock/check'
import FileUpload from '@/components/FileUpload'
import { StockCheckApi } from '@/api/erp/stock/check'
import StockCheckItemForm from './components/StockCheckItemForm.vue'

export default {
  name: 'StockCheckForm',
  components: { ExcelImportForm, FileUpload, StockCheckItemForm },
  data() {
    return {
      dialogVisible: false,
      dialogTitle: '',
      formLoading: false,
      formType: 'create',
      subTabsName: 'item',
      formData: this.defaultForm(),
      formRules: {
        checkTime: [{ required: true, message: '盘点时间不能为空', trigger: 'blur' }]
      }
    }
  },
  computed: {
    disabled() {
      return this.formType === 'detail'
    }
  },
  methods: {
    importStockCheckItem,
    importStockCheckItemTemplate,
    handleImportItems({ rows }) {
      if (!rows?.length) return
      // 追加解析成功的明细，移除新增时的默认空行
      const items = this.formData.items.filter(item => item.productId)
      this.formData.items = [...items, ...rows.map(row => ({
        ...row,
        productPrice: row.productPrice ?? undefined
      }))]
    },
    defaultForm() {
      return {
        id: undefined,
        checkTime: undefined,
        remark: undefined,
        fileUrl: '',
        items: [],
        no: undefined
      }
    },
    open(type, id) {
      this.formType = type || 'create'
      this.dialogTitle = this.formType === 'detail'
        ? '库存盘点详情'
        : this.formType === 'update' ? '修改库存盘点' : '新增库存盘点'
      this.formData = this.defaultForm()
      this.subTabsName = 'item'
      this.dialogVisible = true
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
      if (id === undefined || id === null) return

      this.formLoading = true
      StockCheckApi.getStockCheck(id)
        .then((response) => {
          const detail = response.data
          this.formData = Object.assign(this.defaultForm(), detail)
          this.formData.items = (detail.items || []).map(row => ({
            ...row,
            productPrice: row.productPrice ?? undefined
          }))
        })
        .finally(() => {
          this.formLoading = false
        })
    },
    cancel() {
      this.dialogVisible = false
      this.resetForm()
    },
    resetForm() {
      this.formData = this.defaultForm()
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    submitForm() {
      this.$refs.form.validate((valid) => {
        if (!valid) return
        if (!this.formData.items?.length) return this.$modal.msgWarning('产品明细不能为空')
        const itemForm = this.$refs.itemForm
        const submit = () => {
          this.formLoading = true
          const request = this.formType === 'create'
            ? StockCheckApi.createStockCheck(this.formData)
            : StockCheckApi.updateStockCheck(this.formData)
          request
            .then(() => {
              this.$modal.msgSuccess(this.formType === 'create' ? '新增成功' : '修改成功')
              this.dialogVisible = false
              this.$emit('success')
            })
            .finally(() => {
              this.formLoading = false
            })
        }
        if (itemForm && itemForm.validate) {
          itemForm.validate((itemValid) => {
            if (itemValid) submit()
          })
        } else {
          submit()
        }
      })
    }
  }
}
</script>

<style scoped>
.item-card {
  margin-bottom: 20px;
}

.dialog-footer {
  text-align: right;
}
</style>
