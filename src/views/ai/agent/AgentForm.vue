<template>
  <el-dialog
    :title="title"
    :visible.sync="visible"
    width="720px"
    @closed="$emit('closed')"
  >
    <el-form
      ref="form"
      v-loading="loading"
      :model="formData"
      :rules="rules"
      label-width="110px"
    >
      <el-form-item
        label="Agent 名称"
        prop="name"
      >
        <el-input
          v-model="formData.name"
          maxlength="64"
        />
      </el-form-item>
      <el-form-item
        label="分类"
        prop="category"
      >
        <el-select v-model="formData.category">
          <el-option
            v-for="d in getDictDatas('ai_agent_category')"
            :key="d.value"
            :label="d.label"
            :value="Number(d.value)"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="描述">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          maxlength="500"
        />
      </el-form-item>
      <el-form-item
        label="模型供应商"
        prop="providerId"
      >
        <model-provider-select
          v-model="formData.providerId"
          @change="formData.modelId = undefined"
        />
      </el-form-item>
      <el-form-item
        label="对话模型"
        prop="modelId"
      >
        <model-select
          v-model="formData.modelId"
          :type="AiModelTypeEnum.CHAT"
          :provider-id="formData.providerId"
        />
      </el-form-item>
      <el-form-item label="系统指令">
        <el-input
          v-model="formData.systemPrompt"
          type="textarea"
          :rows="5"
          maxlength="10000"
        />
      </el-form-item>
      <el-form-item label="欢迎语">
        <el-input
          v-model="formData.welcomeMessage"
          type="textarea"
          :rows="2"
          maxlength="500"
        />
      </el-form-item>
      <el-form-item label="MCP">
        <el-switch v-model="formData.mcpEnabled" />
        <mcp-select
          v-model="formData.mcpIds"
          multiple
          clearable
          :disabled="!formData.mcpEnabled"
          placeholder="请选择 MCP"
        />
      </el-form-item>
      <el-form-item label="技能">
        <el-switch v-model="formData.skillEnabled" />
        <el-select
          v-model="formData.skillIds"
          multiple
          filterable
          clearable
          :disabled="!formData.skillEnabled"
          @visible-change="loadOptions($event, 'skill')"
        >
          <el-option
            v-for="item in options.skill"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="工作流">
        <el-switch v-model="formData.workflowEnabled" />
        <el-select
          v-model="formData.workflowIds"
          multiple
          filterable
          clearable
          :disabled="!formData.workflowEnabled"
          @visible-change="loadOptions($event, 'workflow')"
        >
          <el-option
            v-for="item in options.workflow"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="知识库">
        <el-switch v-model="formData.knowledgeEnabled" />
        <KnowledgeSelect
          v-if="formData.knowledgeEnabled"
          v-model="formData.knowledgeBaseIds"
        />
      </el-form-item>
      <el-form-item label="工具">
        <el-switch v-model="formData.toolEnabled" />
        <el-select
          v-model="formData.toolIds"
          multiple
          filterable
          clearable
          :disabled="!formData.toolEnabled"
          @visible-change="loadOptions($event, 'tool')"
        >
          <el-option
            v-for="item in options.tool"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="子 Agent">
        <el-switch v-model="formData.subAgentEnabled" />
        <el-select
          v-model="formData.subAgentIds"
          multiple
          filterable
          clearable
          :disabled="!formData.subAgentEnabled"
          @visible-change="loadOptions($event, 'subAgent')"
        >
          <el-option
            v-for="item in options.subAgent"
            :key="item.id"
            :label="item.name"
            :value="item.id"
            :disabled="String(item.id) === String(formData.id)"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="Hook">
        <el-select
          v-model="formData.hookIds"
          multiple
          filterable
          clearable
          @visible-change="loadOptions($event, 'hook')"
        >
          <el-option
            v-for="item in options.hook"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="对话能力">
        <el-select
          v-model="formData.sandboxConfigId"
          placeholder="请选择沙箱"
          clearable
          filterable
          @visible-change="loadOptions($event, 'sandbox')"
        >
          <el-option
            v-for="item in options.sandbox"
            :key="item.id"
            :value="item.id"
            :label="item.name"
          />
        </el-select>
        <el-checkbox v-model="formData.webSearchEnabled">联网搜索</el-checkbox>
        <el-checkbox v-model="formData.memoryEnabled">长期记忆</el-checkbox>
      </el-form-item>
      <el-form-item label="头像地址"><el-input v-model="formData.avatar" /></el-form-item>
      <el-form-item label="排序"><el-input-number
        v-model="formData.sort"
        :min="0"
      /></el-form-item>
      <el-form-item label="温度参数">
        <el-input-number
          v-model="formData.temperature"
          :min="0"
          :max="2"
          :step="0.1"
        />
      </el-form-item>
      <el-form-item label="回复 Token 上限">
        <el-input-number
          v-model="formData.maxTokens"
          :min="1"
        />
      </el-form-item>
      <el-form-item label="预设问题">
        <el-select
          v-model="formData.presetQuestions"
          multiple
          filterable
          allow-create
          default-first-option
          placeholder="输入后回车添加"
        />
      </el-form-item>
      <el-form-item label="敏感词过滤"><el-switch v-model="formData.sensitiveFilterEnabled" /></el-form-item>
      <el-form-item
        v-if="formData.sensitiveFilterEnabled"
        label="敏感词配置"
        prop="sensitiveWordConfigId"
        :rules="[{ required: true, message: '请选择敏感词配置' }]"
      >
        <el-select
          v-model="formData.sensitiveWordConfigId"
          filterable
          clearable
          placeholder="请选择敏感词配置"
          @visible-change="loadOptions($event, 'sensitive')"
        >
          <el-option
            v-for="item in options.sensitive"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        :loading="loading"
        @click="submit"
      >确定</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { getSimpleToolList } from '@/api/ai/tool'
import { getSimpleHookList } from '@/api/ai/hook'
import { getSimpleWorkflowList } from '@/api/ai/workflow'
import KnowledgeSelect from '../knowledge/components/KnowledgeSelect.vue'
import { getSimpleSensitiveWordConfigList } from '@/api/ai/safety'
import { SkillApi } from '@/api/ai/skill'
import { SandboxApi } from '@/api/ai/sandbox'
import { AgentApi } from '@/api/ai/agent'
import { AiModelTypeEnum } from '@/views/ai/utils/constants'
import ModelProviderSelect from '@/views/ai/model/components/ModelProviderSelect.vue'
import ModelSelect from '@/views/ai/model/components/ModelSelect.vue'
import McpSelect from '@/views/ai/mcp/components/McpSelect.vue'

function initialForm() {
  return {
    name: '',
    category: undefined,
    avatar: '',
    sort: 0,
    temperature: undefined,
    maxTokens: undefined,
    presetQuestions: [],
    sensitiveFilterEnabled: false,
    sensitiveWordConfigId: undefined,
    description: '',
    providerId: undefined,
    modelId: undefined,
    systemPrompt: '',
    welcomeMessage: '',
    mcpEnabled: false,
    skillEnabled: false,
    skillIds: [],
    workflowEnabled: false,
    workflowIds: [],
    knowledgeEnabled: false,
    knowledgeBaseIds: [],
    toolEnabled: false,
    toolIds: [],
    subAgentEnabled: false,
    subAgentIds: [],
    hookIds: [],
    webSearchEnabled: false,
    memoryEnabled: false,
    sandboxConfigId: undefined,
    mcpIds: []
  }
}

export default {
  name: 'AiAgentForm',
  components: { KnowledgeSelect, ModelProviderSelect, ModelSelect, McpSelect },
  data() {
    return {
      AiModelTypeEnum,
      options: {},
      visible: false,
      loading: false,
      title: '',
      formData: initialForm(),
      rules: {
        name: [{ required: true, message: '请输入 Agent 名称', trigger: 'blur' }],
        category: [{ required: true, message: '请选择分类', trigger: 'change' }],
        providerId: [{ required: true, message: '请选择供应商', trigger: 'change' }],
        modelId: [{ required: true, message: '请选择对话模型', trigger: 'change' }]
      }
    }
  },
  methods: {
    async loadOptions(visible, key) {
      if (!visible) return
      const loaders = {
        skill: SkillApi.getSkillSimpleList,
        workflow: getSimpleWorkflowList,
        sensitive: getSimpleSensitiveWordConfigList,
        tool: getSimpleToolList,
        subAgent: AgentApi.getAgentSimpleList,
        sandbox: SandboxApi.getUsableSandboxConfigSimpleList,
        hook: getSimpleHookList
      }
      const { data } = await loaders[key]()
      this.$set(this.options, key, data)
    },
    async open(id, draft) {
      this.title = id ? '编辑 Agent' : '新增 Agent'
      this.formData = { ...initialForm(), ...draft }
      this.visible = true
      this.$nextTick(() => this.$refs.form.clearValidate())
      if (!id) {
        if (draft?.sensitiveWordConfigId) this.loadOptions(true, 'sensitive')
        return
      }
      this.loading = true
      try {
        const { data } = await AgentApi.getAgentMy(id)
        if (!data) {
          this.$message.error('Agent 不存在')
          throw new Error('Agent 不存在')
        }
        this.formData = { ...initialForm(), ...data, id: data.id ?? id }
        if (data.sensitiveWordConfigId) this.loadOptions(true, 'sensitive')
        if (data.sandboxConfigId) this.loadOptions(true, 'sandbox')
        for (const key of ['skill', 'workflow', 'tool', 'subAgent', 'hook']) {
          const field = key + 'Ids'
          if (data[field] && data[field].length) this.loadOptions(true, key)
        }
      } catch (error) {
        this.visible = false
        throw error
      } finally {
        this.loading = false
      }
    },
    async submit() {
      if (this.loading || !(await this.$refs.form.validate().catch(() => false))) return
      this.loading = true
      try {
        const save = this.formData.id ? AgentApi.updateAgentMy : AgentApi.createAgentMy
        await save({ ...this.formData, sensitiveWordConfigId: this.formData.sensitiveWordConfigId || undefined })
        this.$message.success('保存成功')
        this.visible = false
        this.$emit('success')
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
