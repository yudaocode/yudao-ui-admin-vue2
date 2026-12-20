<template>
  <div class="excel-import">
    <el-button
      type="warning"
      :size="size"
      plain
      icon="el-icon-upload2"
      :disabled="loading"
      @click="open"
    >
      {{ detail ? '导入明细' : '导入' }}
    </el-button>
    <el-dialog
      :visible.sync="visible"
      :title="title"
      width="410px"
      append-to-body
      :show-close="!loading"
      :close-on-click-modal="false"
      :close-on-press-escape="!loading"
    >
      <el-upload
        ref="upload"
        action="#"
        drag
        accept=".xlsx,.xls"
        :limit="1"
        :auto-upload="false"
        :disabled="loading"
        :on-change="handleChange"
        :on-remove="handleRemove"
        :on-exceed="handleExceed"
      >
        <i class="el-icon-upload" />
        <div class="el-upload__text">
          将文件拖到此处，或
          <em>点击上传</em>
        </div>
        <div
          slot="tip"
          class="el-upload__tip"
        >
          <div v-if="updateText">
            <el-checkbox
              v-model="updateSupport"
              :disabled="loading"
            >{{ updateText }}</el-checkbox>
          </div>
          仅允许导入 xls、xlsx 格式文件。
          <el-link
            type="primary"
            :disabled="loading"
            @click="downloadTemplate"
          >下载模板</el-link>
        </div>
      </el-upload>
      <span slot="footer">
        <el-button
          type="primary"
          :loading="loading"
          @click="submit"
        >确 定</el-button>
        <el-button
          :disabled="loading"
          @click="visible = false"
        >取 消</el-button>
      </span>
    </el-dialog>
  </div>
</template>
<script>
export default {
  name: 'ExcelImportForm',
  props: {
    title: { type: String, required: true },
    templateFileName: { type: String, required: true },
    importApi: { type: Function, required: true },
    templateApi: { type: Function, required: true },
    size: { type: String, default: 'small' },
    detail: Boolean,
    updateText: { type: String, default: '' }
  },
  data() {
    return { visible: false, loading: false, file: null, updateSupport: false }
  },
  methods: {
    open() {
      this.file = null
      this.updateSupport = false
      this.visible = true
      this.$nextTick(() => this.$refs.upload?.clearFiles())
    },
    handleChange(file) {
      if (!/\.xlsx?$/i.test(file.name)) {
        this.file = null
        this.$refs.upload?.clearFiles()
        this.$modal.msgError('仅允许导入 xls、xlsx 格式文件')
        return
      }
      this.file = file.raw
    },
    handleRemove() {
      this.file = null
    },
    handleExceed(files) {
      if (!this.$refs.upload || !files?.length) return
      this.$refs.upload.clearFiles()
      this.$refs.upload.handleStart(files[0])
    },
    async downloadTemplate() {
      if (this.loading) return
      this.loading = true
      try {
        const blob = await this.templateApi()
        this.$download.excel(blob, this.templateFileName)
      } catch (error) {
        console.error('模板下载失败', error)
      } finally {
        this.loading = false
      }
    },
    async submit() {
      if (this.loading) return
      if (!this.file) return this.$modal.msgError('请上传文件')
      this.loading = true
      try {
        const { data } = await this.importApi(this.file, this.updateSupport)
        if (!data) return this.$modal.msgError('未获取到导入结果')
        const rows = data.rows || []
        const createNames = data.createNames || []
        const updateNames = data.updateNames || []
        const failures = Object.entries(data.failureNames || {})
        const lines = this.detail
          ? ['成功解析明细：' + rows.length + ' 条']
          : [
            '上传成功数量：' + createNames.length + ' ' + createNames.join('、'),
            '更新成功数量：' + updateNames.length + ' ' + updateNames.join('、')
          ]
        lines.push('失败数量：' + failures.length)
        failures.slice(0, 10).forEach(([name, reason]) => lines.push(name + '：' + reason))
        if (failures.length > 10) lines.push('...')
        this.visible = false
        this.$emit('success', data)
        const content = this.$createElement(
          'div',
          { style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }},
          lines.join('\n')
        )
        this.$alert(content, '导入结果').catch(() => {})
      } catch (error) {
        // 请求层统一提示，保留文件供重试
        console.error('导入失败', error)
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
<style scoped>
.excel-import {
  display: inline-block;
  margin: 0 10px;
}
</style>
