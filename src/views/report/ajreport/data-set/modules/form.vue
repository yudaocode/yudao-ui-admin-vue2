<template>
  <el-dialog
    :title="form.id ? '编辑数据集' : '新增数据集'"
    :visible.sync="visible"
    :close-on-click-modal="!busy"
    :close-on-press-escape="!busy"
    :show-close="!busy"
    width="850px"
    append-to-body
  >
    <el-form
      ref="editor"
      :model="form"
      :disabled="busy"
      label-width="110px"
    >
      <el-row>
        <el-col :span="12">
          <el-form-item
            label="名称"
            prop="name"
            required
          ><el-input v-model.trim="form.name" /></el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item
            label="编码"
            prop="code"
            required
          >
            <el-input
              v-model.trim="form.code"
              :disabled="!!form.id"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="描述"><el-input v-model="form.description" /></el-form-item>
      <el-form-item label="类型">
        <el-radio-group
          v-model="form.type"
          :disabled="!!form.id"
        >
          <el-radio label="sql">数据源查询</el-radio>
          <el-radio label="http">HTTP</el-radio>
        </el-radio-group>
      </el-form-item>
      <template v-if="form.type === 'sql'">
        <el-form-item
          label="数据源"
          prop="sourceCode"
          required
        >
          <el-select
            v-model="form.sourceCode"
            filterable
          >
            <el-option
              v-for="source in sources"
              :key="source.code"
              :label="source.name"
              :value="source.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item
          label="查询内容"
          prop="query"
          required
        >
          <el-input
            v-model="form.query"
            type="textarea"
            :rows="5"
            placeholder="输入 SQL 或对应数据源的查询配置"
          />
        </el-form-item>
      </template>
      <el-form-item
        v-else-if="form.http.raw !== undefined"
        label="原始请求配置"
        prop="http.raw"
        required
      >
        <el-input
          v-model="form.http.raw"
          type="textarea"
          :rows="8"
        />
      </el-form-item>
      <template v-else>
        <el-form-item
          label="请求地址"
          prop="http.apiUrl"
          required
        >
          <el-input v-model.trim="form.http.apiUrl">
            <el-select
              slot="prepend"
              v-model="form.http.method"
              style="width: 100px"
            >
              <el-option
                label="GET"
                value="GET"
              />
              <el-option
                label="POST"
                value="POST"
              />
            </el-select>
          </el-input>
        </el-form-item>
        <el-form-item label="请求头"><el-input
          v-model="form.http.header"
          type="textarea"
        /></el-form-item>
        <el-form-item label="请求体"><el-input
          v-model="form.http.body"
          type="textarea"
        /></el-form-item>
      </template>
      <el-form-item label="缓存时间">
        <el-input-number
          v-model="form.cacheTime"
          :min="0"
          :max="86400"
          :precision="0"
        />
        秒，0 表示不缓存
      </el-form-item>
      <el-form-item label="启用">
        <el-switch
          v-model="form.status"
          :active-value="0"
          :inactive-value="1"
        />
      </el-form-item>
      <el-tabs v-model="tab">
        <el-tab-pane
          label="查询参数"
          name="params"
        >
          <el-table :data="form.params">
            <el-table-column label="参数类型">
              <template slot-scope="{ row }"><el-input v-model="row.type" /></template>
            </el-table-column>
            <el-table-column label="校验脚本">
              <template slot-scope="{ row }">
                <el-input
                  v-model="row.validationScript"
                  :disabled="!canScript"
                />
              </template>
            </el-table-column>
            <el-table-column label="参数名">
              <template slot-scope="{ row }">
                <el-input
                  v-model.trim="row.name"
                  :disabled="['pageNo', 'pageSize'].includes(row.name)"
                />
              </template>
            </el-table-column>
            <el-table-column label="描述">
              <template slot-scope="{ row }"><el-input v-model="row.description" /></template>
            </el-table-column>
            <el-table-column label="示例值">
              <template slot-scope="{ row }"><el-input v-model="row.sampleValue" /></template>
            </el-table-column>
            <el-table-column
              label="必填"
              width="70"
            >
              <template slot-scope="{ row }"><el-switch v-model="row.required" /></template>
            </el-table-column>
            <el-table-column width="80">
              <template slot-scope="scope">
                <el-button
                  type="text"
                  @click="form.params.splice(scope.$index, 1)"
                >删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-button
            type="text"
            @click="form.params.push({ name: '', required: false })"
          >添加参数</el-button>
        </el-tab-pane>
        <el-tab-pane
          label="数据转换"
          name="transforms"
        >
          <el-row
            v-for="(item, i) in form.transforms"
            :key="i"
          >
            <el-col :span="5">
              <el-select
                v-model="item.stage"
                :disabled="locked || item.type === 'dict'"
              >
                <el-option
                  label="前置"
                  value="before"
                />
                <el-option
                  label="后置"
                  value="after"
                />
              </el-select>
            </el-col>
            <el-col :span="5">
              <el-select
                v-model="item.type"
                :disabled="locked"
              >
                <el-option
                  v-if="item.stage !== 'before'"
                  label="字段映射"
                  value="dict"
                />
                <el-option
                  v-if="canScript"
                  label="JavaScript"
                  value="js"
                />
                <el-option
                  v-if="canScript"
                  label="Java Bean"
                  value="javaBean"
                />
              </el-select>
            </el-col>
            <el-col :span="12">
              <el-input
                v-model="item.transformScript"
                :disabled="locked"
                type="textarea"
              />
            </el-col>
            <el-col :span="2">
              <el-button
                type="text"
                :disabled="locked"
                @click="form.transforms.splice(i, 1)"
              >删除</el-button>
            </el-col>
          </el-row>
          <el-button
            type="text"
            :disabled="locked"
            @click="form.transforms.push({ type: 'dict', stage: 'after', transformScript: '' })"
          >
            添加转换
          </el-button>
        </el-tab-pane>
        <el-tab-pane
          label="测试结果"
          name="result"
        >
          <el-table
            :data="rows"
            max-height="260"
          >
            <el-table-column
              v-for="key in columns"
              :key="key"
              :label="key"
              min-width="150"
            >
              <template slot-scope="{ row }">{{ row[key] }}</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-form>
    <div slot="footer">
      <el-button
        :disabled="busy"
        @click="visible = false"
      >取消</el-button>
      <el-button
        :loading="busy"
        @click="submit(true)"
      >测试预览</el-button>
      <el-button
        type="primary"
        :loading="busy"
        :disabled="!tested"
        @click="submit(false)"
      >保存</el-button>
    </div>
  </el-dialog>
</template>
<script>
import { checkPermi } from '@/utils/permission'
import * as Api from '@/api/report/ajreport/data-set'
import { DataSourceApi } from '@/api/report/ajreport/data-source'
export default {
  name: 'AjDataSetForm',
  data() {
    return {
      form: { http: {}, transforms: [], params: [] },
      sources: [],
      visible: false,
      busy: false,
      tested: false,
      rows: [],
      columns: [],
      tab: 'params'
    }
  },
  computed: {
    canScript() {
      return checkPermi(['report:aj:data-set:script'])
    },
    locked() {
      return !this.canScript && this.form.transforms.some((item) => ['js', 'javaBean'].includes(item.type))
    }
  },
  watch: {
    form: {
      deep: true,
      handler() {
        this.tested = false
        this.rows = []
        this.columns = []
      }
    }
  },
  methods: {
    sampleResult(rows) {
      const limit = 262144
      const result = JSON.stringify(rows)
      if (result.length <= limit) return result
      const shorter = JSON.stringify(
        rows.map((row) =>
          Object.fromEntries(
            Object.entries(row).map(([key, value]) => [
              key,
              typeof value === 'string' && value.length > 200 ? value.slice(0, 200) + '…' : value
            ])
          )
        )
      )
      return shorter.length <= limit
        ? shorter
        : JSON.stringify(rows.map((row) => Object.fromEntries(Object.keys(row).map((key) => [key, null]))))
    },
    async open(type, id) {
      if (this.busy) return
      this.busy = true
      try {
        const row = id ? (await Api.getDataSet(id)).data : { type: 'sql', status: 0, cacheTime: 0 }
        if (!row || (id && row.version == null)) return this.$message.error('未获取到数据集版本')
        const http = { apiUrl: '', method: 'GET', header: '', body: '' }
        if (row.type === 'http' && row.query) {
          try {
            const parsed = JSON.parse(row.query)
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error()
            Object.assign(http, parsed)
          } catch {
            http.raw = row.query
            this.$message.warning('HTTP 请求配置不是标准 JSON 对象，按原文编辑')
          }
          for (const key of ['header', 'body']) {
            if (http[key] && typeof http[key] === 'object') http[key] = JSON.stringify(http[key])
          }
        }
        this.form = {
          ...row,
          params: row.params || [],
          transforms: row.transforms || [],
          query: row.type === 'sql' ? row.query : '',
          http
        }
        this.tab = 'params'
        this.sources = (await DataSourceApi.getSimpleDataSourceList()).data
        this.visible = true
        this.$nextTick(() => this.$refs.editor.clearValidate())
      } catch (e) {
        this.$message.error(e.message || '加载失败')
      } finally {
        this.busy = false
      }
    },
    async submit(test) {
      if (!(await this.$refs.editor.validate().catch(() => false))) return
      const { http, ...data } = this.form
      if (
        data.params.some((p) => !p.name) ||
        new Set(data.params.map((p) => p.name)).size !== data.params.length
      ) {
        return this.$message.warning('参数名不能为空或重复')
      }
      if (data.params.some((p) => p.validationScript && p.validationScript.length > 2048)) {
        return this.$message.warning('参数校验脚本不能超过 2048 个字符')
      }
      if (
        data.transforms.some(
          (row) =>
            !row.type ||
            !row.transformScript ||
            !row.transformScript.trim() ||
            row.transformScript.length > 10800
        )
      ) {
        return this.$message.warning('请完整填写转换类型和内容，内容不能超过 10800 个字符')
      }
      const { id, type } = data
      const query = type === 'sql' ? data.query : http.raw !== undefined ? http.raw : JSON.stringify(http)
      const sourceCode = type === 'sql' ? data.sourceCode : undefined
      const sorted = (list) => list.map((item, i) => ({ ...item, sort: i + 1 }))
      const payload = {
        id,
        type,
        query,
        sourceCode,
        params: sorted(data.params),
        transforms: sorted(data.transforms)
      }
      this.busy = true
      try {
        if (test) {
          this.tested = false
          const res = await Api.testDataSet(payload)
          this.rows = res.data.list || []
          this.columns = this.rows.length ? Object.keys(this.rows[0]) : res.data.columns || []
          this.tested = true
          this.tab = 'result'
          return
        }
        if (!this.tested) return
        const sample = this.rows.length
          ? this.rows.slice(0, 1)
          : this.columns.length
            ? [Object.fromEntries(this.columns.map((k) => [k, null]))]
            : []
        await (id ? Api.updateDataSet : Api.createDataSet)({
          ...data,
          ...payload,
          sampleResult: this.sampleResult(sample)
        })
        this.visible = false
        this.$message.success('保存成功')
        this.$emit('success')
      } catch (error) {
        if (error.message) this.$message.error(error.message)
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
