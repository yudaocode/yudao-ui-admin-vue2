<template>
  <div
    v-loading="busy"
    class="document-page"
  >
    <div class="tools">
      <strong>{{ detail.reportName || code }}</strong>
      <el-select
        v-if="design"
        v-model="codes"
        multiple
        filterable
        collapse-tags
        placeholder="选择数据集"
        @change="updateFields"
      >
        <el-option
          v-for="item in sets"
          :key="item.code"
          :label="item.name"
          :value="item.code"
        />
      </el-select>
      <label
        v-for="field in fields"
        :key="field.code + '.' + field.name"
      >
        {{ field.label || field.name }}
        <el-date-picker
          v-if="['date', 'datetime'].includes(field.type)"
          v-model="field.value"
          :type="field.type"
          :value-format="field.type === 'date' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm:ss'"
        />
        <el-select
          v-else-if="field.type === 'select' && field.options"
          v-model="field.value"
          :multiple="!!field.multiple"
          clearable
          filterable
        >
          <el-option
            v-for="option in field.options"
            :key="option.value"
            :value="option.value"
            :label="option.label"
          />
        </el-select>
        <el-input
          v-else
          v-model="field.value"
          :type="field.type === 'number' ? 'number' : 'text'"
        />
      </label>
      <el-input
        v-if="!fields.length"
        v-model="params"
        placeholder="查询参数 JSON"
      />
      <template v-if="design">
        <el-upload
          action=""
          :auto-upload="false"
          :show-file-list="false"
          :on-change="importFile"
          :accept="{ excel: '.xlsx', word: '.docx', pdf: '.pdf' }[type]"
        >
          <el-button :disabled="!ready">导入</el-button>
        </el-upload>
        <el-button
          v-hasPermi="['report:aj:document:design']"
          type="primary"
          :disabled="!ready"
          @click="save"
        >
          保存
        </el-button>
      </template>
      <template v-else>
        <el-button
          type="primary"
          @click="load"
        >查询</el-button>
        <el-select
          v-if="type === 'excel'"
          v-model="format"
        >
          <el-option
            label="Excel"
            value="excel"
          />
          <el-option
            label="PDF"
            value="pdf"
          />
          <el-option
            label="Word"
            value="word"
          />
        </el-select>
        <el-button
          :disabled="!ready"
          @click="download(false)"
        >导出</el-button>
        <el-button
          :disabled="!ready"
          @click="download(true)"
        >打印</el-button>
      </template>
    </div>
    <el-pagination
      v-if="paging"
      :current-page="paging.page"
      :page-size="paging.size"
      :total="paging.total"
      layout="prev,pager,next"
      @current-change="changePage"
    />
    <el-alert
      v-if="error"
      type="error"
      :closable="false"
      :title="error"
    />
    <div
      ref="host"
      class="host"
    />
  </div>
</template>
<script>
import { checkPermi } from '@/utils/permission'
import { increaseReportViewCount } from '@/api/report/ajreport/report'
import * as echarts from 'echarts'
import * as Api from '@/api/report/ajreport/document'
import { getDataSetByCode, getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { loadUniverRuntime } from '../utils'
import { loadUniverDocsRuntime, parseDocSnapshot } from '../word/components/univer-docs'
import {
  resolvePagedSheetId,
  getPagingFallbackReason,
  paginateSnapshot
} from '../excel/components/sheet-pagination'
import { parseSnapshot, getViewConfig, trimBlank } from '../excel/components/view-config'
import {
  loadUniverDocsWorkbench,
  attachWordWorkbenchStyle,
  AJ_WORD_WORKBENCH_HOST_OPTIONS,
  summarizeContract as summarizeWord
} from '../word/components/univer-docs-workbench'
import {
  checkContract,
  summarizeContract,
  loadUniverWorkbench,
  attachUniverWorkbenchStyle,
  AJ_WORKBENCH_OPTIONS,
  AJ_SHEETS_CONTRACT_OPTIONS
} from '../excel/components/univer-workbench'
import { findMergedLayoutCell, readSeriesChartData } from '../excel/components/chart-data'
import { refreshChartOptions, toEChartsOption } from '../excel/components/excel-chart'
import * as pdf from '../pdf/components/univer-pdfs'

function renderChart(element, chart) {
  const instance = echarts.init(element)
  const update = (next) =>
    instance.setOption(toEChartsOption(refreshChartOptions(next.chartOptions || {})), true)
  update(chart)
  const observer = new ResizeObserver(() => instance.resize())
  observer.observe(element)
  return {
    update,
    dispose() {
      observer.disconnect()
      instance.dispose()
    }
  }
}

export default {
  name: 'ReportAjDocumentViewer',
  beforeRouteUpdate(to, from, next) {
    this.leave(next)
  },
  beforeRouteLeave(to, from, next) {
    this.leave(next)
  },
  props: {
    share: { type: Function, default: null },
    reportCode: { type: String, default: '' },
    reportType: { type: String, default: '' }
  },
  data() {
    return {
      detail: {},
      code: this.share ? '' : this.reportCode || this.$route.query.reportCode,
      type: '',
      design: this.$route.path.endsWith('/designer'),
      ready: false,
      busy: false,
      error: '',
      params: '',
      fields: [],
      outputParams: '',
      codes: [],
      sets: [],
      datasets: [],
      paging: null,
      format: 'excel'
    }
  },
  mounted() {
    this.load()
  },
  beforeDestroy() {
    this.clearPrint()
    this.dispose()
  },
  methods: {
    async leave(next) {
      if (this.design && this.busy) return next(false)
      if (this.design && this.ready) {
        if (this.savedDesign && this.handle) {
          try {
            if (this.handle.endEditing) await this.handle.endEditing()
            const snapshot = this.type === 'pdf' ? this.handle.getSnapshot() : await this.handle.save()
            if (this.savedDesign === JSON.stringify([snapshot, this.codes, this.params])) return next()
          } catch {
            // 读取快照失败时仍需确认离开
          }
        }
        return this.$confirm('请确认报表修改已保存，继续离开？')
          .then(() => next())
          .catch(() => next(false))
      }
      next()
    },
    clearPrint() {
      if (this.frame) this.frame.remove()
      if (this.printUrl) URL.revokeObjectURL(this.printUrl)
    },
    printBlob(blob) {
      this.clearPrint()
      const frame = document.createElement('iframe')
      frame.style.cssText = 'position:fixed;width:1px;height:1px;bottom:0;right:0;border:0'
      this.frame = frame
      this.printUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      frame.onload = () => {
        try {
          frame.contentWindow.print()
        } catch {
          window.open(this.printUrl, '_blank', 'noopener')
        }
      }
      frame.src = this.printUrl
      document.body.appendChild(frame)
    },
    dispose() {
      this.ready = false
      if (this.handle) {
        this.handle.dispose()
        this.handle = null
      }
      if (this.release) {
        this.release()
        this.release = null
      }
      if (this.$refs.host) this.$refs.host.textContent = ''
    },
    async updateFields() {
      if (this.busy) return
      this.busy = true
      try {
        await this.loadFields()
        this.params = this.designParams()
      } catch (e) {
        this.$message.error(e.message)
      } finally {
        this.busy = false
      }
    },
    designParams(snapshot) {
      const saved = JSON.parse(this.parameters())
      const defaults = this.type === 'excel' && getViewConfig(snapshot)?.params
      const entries = []
      for (const item of this.datasets) {
        if (item.unavailable) {
          if (Object.prototype.hasOwnProperty.call(saved, item.code)) {
            entries.push([item.code, saved[item.code]])
          }
        } else if (item.dataSetParams.length) {
          entries.push([
            item.code,
            Object.fromEntries(
              item.dataSetParams.map(({ name, sampleValue }) => [
                name,
                defaults?.[item.code]?.[name]?.defaultValue ?? saved[item.code]?.[name] ?? sampleValue
              ])
            )
          ])
        }
      }
      return JSON.stringify(Object.fromEntries(entries))
    },
    readFields(data, useUrl) {
      const config =
        data.reportType === 'excel' ? getViewConfig(parseSnapshot(data.content))?.params || {} : {}
      const params = JSON.parse(data.setParam || '{}')
      const fields = []
      let changed = false
      for (const [code, values] of Object.entries(params)) {
        for (const [name, initial] of Object.entries(values || {})) {
          const key = code + '.' + name
          const query = this.$route.query
          const raw = useUrl
            ? query[key] ?? (name !== 'reportCode' || this.share ? query[name] : undefined)
            : null
          if (raw != null && (typeof raw === 'string' || Array.isArray(raw))) {
            values[name] = Array.isArray(raw) ? raw.join(',') : raw
            changed = true
          }
          const setting = config[code]?.[name] || {}
          const value = values[name] ?? initial
          fields.push({
            ...setting,
            code,
            name,
            value:
              setting.type === 'select' && setting.multiple
                ? String(value ?? '')
                  .split(',')
                  .filter(Boolean)
                : value
          })
        }
      }
      return { fields, override: changed ? JSON.stringify(params) : '' }
    },
    async loadTemplate(mergeUrl) {
      try {
        const { data } = this.share ? await this.share('document') : await Api.getDocumentDesign(this.code)
        if (!data) return ''
        const { fields, override } = this.readFields(data, mergeUrl)
        this.fields = fields
        this.params = override || data.setParam || '{}'
        return override
      } catch {
        return ''
      }
    },
    async loadFields() {
      const codes = this.codes
      const datasets = await Promise.all(
        codes.map(async(code) => {
          try {
            const { data } = await getDataSetByCode(code)
            return {
              code,
              name: data.name,
              fields: data.sampleFields || [],
              dataSetParams: data.dataSetParams || data.params || []
            }
          } catch {
            return { code, name: code, fields: [], unavailable: true }
          }
        })
      )
      if (codes !== this.codes) return
      this.datasets = datasets
      if (this.handle && this.handle.setDatasets) this.handle.setDatasets(datasets)
    },
    async load() {
      if (
        !this.share &&
        !checkPermi(
          this.design
            ? ['report:aj:document:design']
            : ['report:aj:document:query', 'report:aj:document:design']
        )
      ) {
        this.error = '没有访问权限'
        return
      }
      if (this.busy) return

      this.error = ''
      this.busy = true
      try {
        if (!this.share && !this.code && this.$route.params.id) {
          const { data } = await Api.getDocument(this.$route.params.id)
          this.code = data.code
        }
        if (!this.share && !this.code) throw new Error('缺少报表编码')
        let setParam = this.params.trim() ? this.parameters() : ''
        const initial = !this.design && !this.ready && !this.fields.length
        if (initial && Object.keys(this.$route.query).some((key) => key !== 'reportCode' || this.share)) {
          setParam = await this.loadTemplate(true)
        }
        let data
        try {
          const result = this.share
            ? await this.share('document-preview', { setParam })
            : this.design
              ? await Api.getDocumentDesign(this.code)
              : await Api.previewDocument({ reportCode: this.code, setParam })
          data = result.data
        } catch (error) {
          if (initial && !this.fields.length) await this.loadTemplate(false)
          throw error
        }
        if (!data) throw new Error('报表不存在')
        const fields = !this.design
          ? this.readFields({ ...data, setParam: data.setParam || setParam }, false).fields
          : []
        const typeBefore = this.type
        const oldCodes = this.codes
        this.codes = data.setCodes || []
        this.type = data.reportType || this.reportType || this.$route.path.split('/').slice(-2)[0]

        if (this.design) {
          this.sets = await getSimpleDataSetList()
            .then((res) => res.data || [])
            .catch(() => [])
          await this.loadFields()
        }
        try {
          await this.mountContent(data.content)
        } catch (error) {
          this.type = typeBefore
          this.codes = oldCodes
          throw error
        }
        this.fields = fields
        this.detail = data
        this.savedDesign = null
        this.codes = data.setCodes || []
        this.outputParams = data.setParam || setParam || '{}'
        if (fields.length || !this.params.trim()) this.params = this.outputParams
        if (!this.share && !this.design && !this.viewed && this.ready) {
          this.viewed = true
          increaseReportViewCount(this.code).catch(() => {})
        }
      } catch (e) {
        this.error = e.message || '打开报表失败'
      } finally {
        this.busy = false
      }
    },
    parameters() {
      const value = JSON.parse(this.params || '{}')
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error('查询参数必须是 JSON 对象')
      }
      for (const field of this.fields) {
        if (Object.prototype.hasOwnProperty.call(value, field.code) && value[field.code]) {
          value[field.code][field.name] = Array.isArray(field.value) ? field.value.join(',') : field.value
        }
      }
      return JSON.stringify(value)
    },
    async changePage(page) {
      if (this.busy || !this.paging) return
      this.busy = true
      try {
        await this.mountContent(this.detail.content, page)
      } catch (e) {
        this.$message.error(e.message)
      } finally {
        this.busy = false
      }
    },
    async mountContent(content, page = 1) {
      if (!this.$refs.host) return
      const element = document.createElement('div')
      element.style.cssText = 'height:100%;width:100%'
      const mode = this.design ? 'edit' : 'view'
      const parse = { excel: parseSnapshot, word: parseDocSnapshot, pdf: pdf.parsePdfSnapshot }[this.type]
      if (!parse) throw new Error('无法识别报表类型')
      let snapshot = parse(content)
      let paging = null
      const config = this.type === 'excel' && !this.design && getViewConfig(snapshot)
      if (config) {
        const pagination = config.pagination
        const sheetId = pagination && pagination.enabled && resolvePagedSheetId(snapshot, pagination)
        if (sheetId) {
          const reason = getPagingFallbackReason(snapshot, sheetId)
          if (reason) this.$message.warning(reason)
          else {
            const size = pagination.pageSize || 50
            const result = paginateSnapshot(snapshot, pagination, page, size)
            if (result) {
              snapshot = result.snapshot
              paging = { page: result.page, total: result.total, size }
            }
          }
        }
        if (config.hideBlank) snapshot = trimBlank(snapshot)
      }
      if (!snapshot && !this.design) throw new Error('请先保存报表设计')
      const old = this.handle
      const previous = this.$refs.host.firstElementChild
      const oldRelease = this.release
      const previousBaseline = this.baseline
      element.style.position = 'absolute'
      element.style.visibility = 'hidden'
      this.$refs.host.appendChild(element)
      try {
        let handle
        if (this.design && this.type !== 'pdf' && this.$route.query.designer !== 'classic') {
          const excel = this.type === 'excel'
          const runtime = excel ? (await loadUniverWorkbench()).runtime : await loadUniverDocsWorkbench()
          const release = await (excel ? attachUniverWorkbenchStyle() : attachWordWorkbenchStyle())
          if (!element.isConnected) return release()
          this.release = release
          if (!excel) this.baseline = summarizeWord(snapshot).metadataKeys
          handle = await runtime.mountWorkbench(element, snapshot, {
            ...(excel ? AJ_WORKBENCH_OPTIONS : AJ_WORD_WORKBENCH_HOST_OPTIONS),
            datasets: this.datasets,
            renderChart,
            onBlocked: (item) => this.$message.warning(item.reason),
            onNotice: (text) => this.$message.warning(text)
          })
        } else if (this.type === 'excel') {
          const runtime = await loadUniverRuntime()
          handle = await runtime.mountWorkbook(element, snapshot, {
            mode,
            hideHeaders: !!(config && config.hideHeaders),
            ...AJ_SHEETS_CONTRACT_OPTIONS,
            renderChart
          })
        } else if (this.type === 'word') {
          const runtime = await loadUniverDocsRuntime()
          handle = await runtime.mountDocument(element, snapshot, { mode })
        } else if (this.design) {
          const runtime = await pdf.loadUniverPdfWorkbench()
          const release = await pdf.attachPdfWorkbenchStyle()
          if (!element.isConnected) return release()
          this.release = release
          this.baseline = pdf.pickBaselineMetadata(snapshot)
          handle = await runtime.mountPdf(element, {
            mode: 'workbench',
            locale: 'zh-CN',
            snapshot: snapshot || undefined,
            datasets: this.datasets,
            ...pdf.buildAjPdfHostOptions(),
            onSave: () => this.save(),
            onBlocked: (item) => this.$message.warning(item.reason)
          })
        } else {
          const runtime = await pdf.loadAjPdfBrowserRuntime()
          const { fonts } = await pdf.resolveAjPdfFonts(runtime)
          const bytes = await runtime.io.encodePdf(snapshot, {
            validator: pdf.ajPdfBrowserRenderValidator,
            stripSampleDataWhenNoData: true,
            render: pdf.buildAjPdfRenderOptions(fonts, (warning) => this.$message.warning(warning.message))
          })
          const viewer = await pdf.loadUniverPdfView()
          const blob = pdf.toPdfBlob(bytes, '报表预览')
          handle = await viewer.mountPdf(element, { mode: 'view', pdf: blob })
          this.pdfBlob = blob
        }
        if (!element.isConnected) return handle.dispose()
        if (old) old.dispose()
        if (previous) previous.remove()
        if (oldRelease) oldRelease()
        element.style.position = ''
        element.style.visibility = ''
        this.paging = paging
        this.handle = handle
        this.ready = true
      } catch (e) {
        element.remove()
        if (this.release && this.release !== oldRelease) this.release()
        this.release = oldRelease
        this.baseline = previousBaseline
        throw e
      }
    },
    async refreshCharts() {
      const host = this.handle
      if (!host.listCharts) return
      for (const item of host.listCharts()) {
        const options = item.chart.chartOptions
        if (!options) continue
        const range = options.rangeArray && options.rangeArray[0]
        let chartData
        if (options.seriesRefs) {
          chartData = readSeriesChartData(await host.save(), options.seriesRefs)
          if (typeof chartData === 'string') {
            this.$message.warning('图表引用失效，已清空数据点，请重新选择数据区域：' + chartData)
            chartData = (options.chartData || []).map((line, index) =>
              index && Array.isArray(line) ? line.map(() => ({ v: null, m: '' })) : line
            )
          }
        } else if (range && range.row && range.column) {
          chartData = host.getRangeValues(item.sheetId, { row: range.row, column: range.column })
        } else continue
        if (JSON.stringify(chartData) !== JSON.stringify(options.chartData)) {
          host.updateChart(item.id, {
            ...item.chart,
            chartOptions: refreshChartOptions({ ...options, chartData })
          })
        }
      }
    },
    async save() {
      if (!checkPermi(['report:aj:document:design'])) return
      if (this.busy || !this.handle) return
      this.busy = true
      try {
        const { reportId, version } = this.detail
        if (!reportId || version == null) throw new Error('报表编号或版本缺失，请重新加载')
        if (this.handle.endEditing) await this.handle.endEditing()
        if (this.type === 'excel') await this.refreshCharts()
        const snapshot =
          this.type === 'pdf'
            ? pdf.stripHostMetadata(this.handle.getSnapshot(), this.baseline)
            : await this.handle.save()
        if (!snapshot) throw new Error('未获取到报表内容')
        if (this.type === 'excel') {
          const broken = checkContract(summarizeContract(snapshot))[0]
          if (broken) throw new Error(broken)
          const cell = findMergedLayoutCell(snapshot)
          if (cell) throw new Error(cell + ' 为合并动态单元格，不支持横向扩展或分组')
        }
        if (
          this.type === 'word' &&
          this.baseline &&
          summarizeWord(snapshot).metadataKeys.some(
            (key) => ['datasets', 'sampleData'].includes(key) && !this.baseline.includes(key)
          )
        ) {
          throw new Error('模板包含临时数据集信息，已取消保存')
        }
        const { data } = await Api.designDocument({
          reportId,
          reportCode: this.code,
          version,
          setParam: this.designParams(snapshot),
          setCodes: this.codes,
          content: JSON.stringify(snapshot)
        })
        this.detail.version = data
        this.savedDesign = JSON.stringify([
          this.type === 'pdf' ? this.handle.getSnapshot() : snapshot,
          this.codes,
          this.params
        ])
        this.$message.success('保存成功')
      } catch (e) {
        if (e.message) this.$message.error(e.message)
      } finally {
        this.busy = false
      }
    },
    async importFile(file) {
      if (!(await this.$confirm('导入将替换当前画布，保存后生效。是否继续？').catch(() => false))) return
      this.busy = true
      try {
        const data = await Api.importDocument(this.type, file.raw)
        await this.mountContent(data.content)
        if (!this.share && !this.design && !this.viewed && this.ready) {
          this.viewed = true
          increaseReportViewCount(this.code).catch(() => {})
        }
        if (data.warnings && data.warnings.length) this.$message.warning('部分内容未导入，请检查版式后保存')
      } catch (e) {
        if (e.message) this.$message.error(e.message)
      } finally {
        this.busy = false
      }
    },
    async download(print) {
      this.busy = true
      try {
        if (!this.ready) return
        if (print && this.type === 'pdf' && this.pdfBlob) return this.printBlob(this.pdfBlob)
        const params = { setParam: this.outputParams }
        if (!this.share) params.reportCode = this.code
        if (this.type === 'excel') params.exportType = print ? 'pdf' : this.format
        const wordPrint = print && this.type === 'word'
        const blob = this.share
          ? await this.share(wordPrint ? 'document-print' : 'document-export', params)
          : await (wordPrint ? Api.printDocument : Api.exportDocument)(params)
        if (print) return this.printBlob(blob)
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download =
          (this.code || this.detail.reportName || '报表') +
          '.' +
          { excel: 'xlsx', word: 'docx', pdf: 'pdf' }[this.type === 'excel' ? this.format : this.type]
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 60000)
      } catch (e) {
        if (e.message) this.$message.error(e.message)
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
<style scoped>
.document-page {
  background: white;
  padding: 16px;
}
.tools {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.tools .el-input {
  flex: 1;
}
.host {
  height: calc(100vh - 175px);
  position: relative;
}
</style>
