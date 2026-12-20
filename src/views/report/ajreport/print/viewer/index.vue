<template>
  <div
    v-loading="loading"
    class="print-page"
  >
    <div class="tools">
      <strong>{{ row.name }}</strong>
      <template v-if="design">
        <el-button
          v-for="item in types"
          :key="item.type"
          size="mini"
          :disabled="!ready"
          @click="engine.addElement(item.type)"
        >
          {{ item.title }}
        </el-button>
        <el-button
          :disabled="!ready"
          @click="engine.undo()"
        >撤销</el-button>
        <el-button
          :disabled="!ready"
          @click="engine.redo()"
        >重做</el-button>
        <el-button
          :disabled="!selection"
          @click="engine.deleteSelected()"
        >删除</el-button>
        <el-select
          v-model="setCode"
          clearable
          filterable
          placeholder="关联数据集"
        >
          <el-option
            v-for="item in sets"
            :key="item.code"
            :label="item.name"
            :value="item.code"
          />
        </el-select>
        <el-button
          v-hasPermi="['report:aj:print:design']"
          type="primary"
          :disabled="!ready"
          @click="save"
        >
          保存
        </el-button>
      </template>
      <template v-else>
        <template v-if="!share && row.setCode">
          <el-input
            v-model="params"
            placeholder="查询参数 JSON"
          />
          <el-button
            :disabled="!hiprint || loading"
            @click="query"
          >查询</el-button>
        </template>
        <el-radio-group
          v-if="row.setCode && !share"
          v-model="mode"
          :disabled="!ready || loading"
          @change="render"
        >
          <el-radio label="single">单份</el-radio>
          <el-radio label="batch">批量</el-radio>
        </el-radio-group>
        <el-button
          type="primary"
          :disabled="!ready"
          @click="print"
        >打印</el-button>
      </template>
    </div>
    <el-alert
      v-if="error"
      :title="error"
      type="error"
      :closable="false"
    />
    <div
      v-if="selection"
      class="tools"
    >
      <span>{{ selection.title }}</span>
      <el-input
        v-for="key in ['title', 'field', 'testData']"
        :key="key"
        :value="selection.options[key]"
        :placeholder="{ title: '标题', field: '绑定字段', testData: '测试数据' }[key]"
        @input="setOption(key, $event)"
      />
      <el-input-number
        v-for="key in ['width', 'height']"
        :key="key"
        :value="selection.options[key]"
        :min="1"
        @change="geometry(key, $event)"
      />
    </div>
    <div
      ref="host"
      class="host"
    />
  </div>
</template>
<script>
import { checkPermi } from '@/utils/permission'
import * as Api from '@/api/report/ajreport/print'
import { getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { getConfiguredHiprintRuntime } from '../runtime/manifest'
import { HiprintHost } from '../runtime/hiprint-runtime'
import { preparePrint, validatePrintContent } from '../runtime/template-safety'
import { buildPrintDataSetData } from '../runtime/print-data-set'
import { DESIGN_ELEMENT_TYPES, PrintDesigner } from '../designer/designer-engine'
export default {
  name: 'ReportAjPrintViewer',
  beforeRouteUpdate(to, from, next) {
    this.leave(next)
  },
  beforeRouteLeave(to, from, next) {
    this.leave(next)
  },
  props: {
    business: { type: Object, default: null },
    share: { type: Function, default: null },
    reportCode: { type: String, default: '' },
    reportType: { type: String, default: '' }
  },
  data() {
    return {
      design: !this.business && !this.share && this.$route.path.endsWith('/designer'),
      row: {},
      types: DESIGN_ELEMENT_TYPES,
      sets: [],
      setCode: '',
      selection: null,
      params: '{}',
      hiprint: null,
      dirty: false,
      loading: false,
      error: '',
      ready: false,
      mode: 'single'
    }
  },
  mounted() {
    this.open()
  },
  beforeDestroy() {
    if (this.engine) this.engine.destroy()
  },
  methods: {
    leave(next) {
      if (this.design && this.loading) return next(false)
      if (this.design && this.ready && (this.dirty || this.setCode !== (this.row.setCode || ''))) {
        return this.$confirm('打印模板未保存，确认离开？')
          .then(() => next())
          .catch(() => next(false))
      }
      next()
    },
    setOption(key, value) {
      this.$set(this.selection.options, key, value)
      this.engine.setOption(key, value)
    },
    async query() {
      this.rows = null
      this.template = null
      this.printData = null
      this.engine.window.jQuery(this.engine.previewElement).empty()
      this.loading = true
      this.ready = false
      this.error = ''
      try {
        const values = JSON.parse(this.params || '{}')
        if (!values || typeof values !== 'object' || Array.isArray(values)) {
          throw new Error('参数必须为 JSON 对象')
        }
        if (this.share && this.row.setCode) {
          this.rows = (await this.share('print-data', { setParam: '{}' })).data
        } else if (this.row.setCode) {
          this.rows = (
            await Api.getPrintData({
              id: this.row.id,
              version: this.row.version,
              setParam: JSON.stringify({ [this.row.setCode]: values })
            })
          ).data
        }
        if (this.$refs.host) this.render()
      } catch (e) {
        this.error = e.message || '查询失败'
      } finally {
        this.loading = false
      }
    },
    async open() {
      if (
        !this.share &&
        !this.business &&
        !checkPermi(
          this.design ? ['report:aj:print:design'] : ['report:aj:print:query', 'report:aj:print:design']
        )
      ) {
        this.error = '没有访问权限'
        return
      }
      this.loading = true
      try {
        const id = this.$route.query.id || this.$route.params.id
        if (!this.business && !this.share && !id) throw new Error('缺少模板编号')
        const { data } = this.business
          ? await Api.getPrintByCode(this.business.code)
          : this.share
            ? await this.share('print')
            : await Api.getPrint(id)
        if (!data || (!this.share && !this.business && data.version == null)) {
          throw new Error('未获取到模板版本')
        }
        this.row = this.business
          ? { ...data, setCode: '' }
          : this.share
            ? { ...data, name: data.reportName, setCode: data.dataSetBound }
            : data
        const content = validatePrintContent(JSON.parse(data.content))
        const runtime = getConfiguredHiprintRuntime()
        if (!this.$refs.host) return
        if (this.design) {
          this.setCode = data.setCode || ''
          this.engine = new PrintDesigner(this.$refs.host, runtime, {
            onSelect: (value) => {
              this.selection = value
            },
            onChange: () => {
              this.dirty = true
            }
          })
          await this.engine.mount(content)
          this.ready = true
          if (checkPermi(['report:aj:data-set:query'])) {
            this.sets = await getSimpleDataSetList()
              .then((res) => res.data || [])
              .catch(() => [])
          }
        } else {
          this.engine = new HiprintHost(this.$refs.host, { runtime, cspMode: 'strict' })
          this.hiprint = await this.engine.load()
          this.content = content
          await this.query()
        }
      } catch (e) {
        this.error = e.message || '无法打开模板'
      } finally {
        this.loading = false
      }
    },
    geometry(key, value) {
      this.engine.setGeometry({ [key]: value })
    },
    render() {
      this.ready = false
      const values = this.business
        ? this.business.rows
        : this.row.setCode
          ? buildPrintDataSetData(this.rows || [], this.mode) || (this.share ? {} : null)
          : {}
      if (!values) return this.$message.warning('没有可打印的数据')
      const prepared = preparePrint(this.content)
      const host = this.engine
      this.template = new this.hiprint.PrintTemplate({ template: host.adopt(prepared.template) })
      this.printData = host.adoptData(prepared.prepareData(values))
      host.window.jQuery(host.previewElement).empty().append(this.template.getHtml(this.printData))
      this.ready = true
    },
    print() {
      if (this.ready && !this.loading) this.template.print(this.printData)
    },
    async save() {
      if (!checkPermi(['report:aj:print:design'])) return
      if (this.loading || !this.ready || !this.design) return
      if (
        this.engine.droppedKeys.length &&
        !(await this.$confirm(
          '以下属性无法保留：' + this.engine.droppedKeys.slice(0, 8).join('、') + '。仍要保存吗？'
        )
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      this.loading = true
      try {
        const content = JSON.stringify(this.engine.getContent())
        const { data } = await Api.designPrint({
          id: this.row.id,
          content,
          setCode: this.setCode || '',
          version: this.row.version
        })
        this.row.version = data
        this.row.setCode = this.setCode
        this.engine.droppedKeys = []
        this.dirty = content !== JSON.stringify(this.engine.getContent())
        this.$message.success('保存成功')
      } catch (error) {
        if (error.message) this.$message.error(error.message)
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
<style scoped>
.print-page {
  padding: 16px;
  background: #fff;
}
.tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.tools .el-input {
  width: 180px;
}
.host {
  height: calc(100vh - 210px);
  overflow: auto;
}
</style>
