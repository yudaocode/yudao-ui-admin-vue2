<template>
  <el-card
    v-loading="loading"
    shadow="never"
  >
    <template v-if="inputs">
      <p>{{ inputs.message || '等待人工确认' }}</p>
      <p v-if="inputs.expireTime">截止时间：{{ parseTime(inputs.expireTime) }}</p>
      <el-form
        label-width="110px"
        :disabled="submitting"
      >
        <el-form-item
          v-for="field in inputs.fields"
          :key="field.name"
          :label="field.label || field.name"
          :required="field.required"
        >
          <el-input-number
            v-if="field.type === 'number'"
            v-model="values[field.name]"
            controls-position="right"
          />
          <el-radio-group
            v-else-if="field.type === 'boolean'"
            v-model="values[field.name]"
          >
            <el-radio :label="true">是</el-radio>
            <el-radio :label="false">否</el-radio>
          </el-radio-group>
          <el-select
            v-else-if="field.type === 'select'"
            v-model="values[field.name]"
            clearable
          >
            <el-option
              v-for="option in field.options"
              :key="option"
              :value="option"
              :label="option"
            />
          </el-select>
          <el-input
            v-else
            v-model="values[field.name]"
            :type="field.type === 'textarea' ? 'textarea' : 'text'"
            maxlength="10000"
          />
        </el-form-item>
        <el-button
          v-hasPermi="['ai:workflow:confirm']"
          type="primary"
          :loading="submitting"
          @click="submit"
        >
          提交确认
        </el-button>
      </el-form>
    </template>
    <el-button
      v-else-if="!loading"
      @click="load"
    >重新加载</el-button>
  </el-card>
</template>
<script>
import { WorkflowRunApi } from '@/api/ai/workflow/run'
export default {
  name: 'WorkflowNodeConfirm',
  props: { runId: { type: [String, Number], required: true }, node: { type: Object, required: true }},
  data() {
    return { loading: false, submitting: false, inputs: null, values: {}}
  },
  created() {
    this.load()
  },
  methods: {
    async load() {
      this.loading = true
      try {
        const { data } = await WorkflowRunApi.getWorkflowRunNode(
          this.runId,
          this.node.nodeKey,
          this.node.iterationIndex
        )
        if (!data || data.status !== 50) return
        this.inputs = data.inputs || {}
        this.values = Object.fromEntries(
          (this.inputs.fields || []).map((field) => [
            field.name,
            ['boolean', 'number'].includes(field.type) ? undefined : ''
          ])
        )
      } catch {
        this.inputs = null
      } finally {
        this.loading = false
      }
    },
    async submit() {
      if (this.submitting || !this.inputs) return
      if (
        (this.inputs.fields || []).some(
          (field) => field.required && (this.values[field.name] == null || this.values[field.name] === '')
        )
      ) { return this.$message.warning('请填写所有必填字段') }
      this.submitting = true
      try {
        const { nodeKey, iterationIndex } = this.node
        await WorkflowRunApi.confirmWorkflowRun({
          runId: this.runId,
          nodeKey,
          iterationIndex,
          values: this.values
        })
        this.$message.success('已提交，运行继续')
        this.$emit('submitted')
      } catch {
        this.submitting = false
      }
    }
  }
}
</script>
