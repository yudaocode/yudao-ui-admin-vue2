<template>
  <div class="app-container process-detail-page">
    <el-card
      v-loading="processInstanceLoading"
      shadow="never"
    >
      <div class="detail-top">
        <div>
          <div class="detail-id">编号：{{ currentId }}</div>
          <div class="detail-title">
            <span>{{ processInstance.name || '-' }}</span>
            <dict-tag
              v-if="processInstance.status !== undefined"
              :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
              :value="processInstance.status"
            />
          </div>
          <div class="detail-meta">
            <span>发起人：{{ startUserName }}</span>
            <span>提交时间：{{ parseTime(processInstance.startTime || processInstance.createTime) }}</span>
          </div>
        </div>
        <el-button
          icon="el-icon-printer"
          @click="handlePrint"
        >打印</el-button>
      </div>

      <el-tabs v-model="activeTab">
        <el-tab-pane
          label="审批详情"
          name="form"
        >
          <el-row :gutter="24">
            <el-col :span="16">
              <el-card shadow="never">
                <div slot="header">申请信息</div>
                <template v-if="isNormalForm">
                  <form-create
                    v-if="detailForm.rule.length"
                    :key="formKey"
                    v-model="fApi"
                    :rule="detailForm.rule"
                    :option="detailForm.option"
                  />
                  <el-empty
                    v-else
                    description="暂无表单信息"
                  />
                </template>
                <template v-else-if="isCustomForm && BusinessFormComponent">
                  <component
                    :is="BusinessFormComponent"
                    :id="processInstance.businessKey"
                  />
                </template>
                <el-empty
                  v-else
                  description="暂无业务表单"
                />
              </el-card>
            </el-col>
            <el-col :span="8">
              <el-card shadow="never">
                <div slot="header">审批时间线</div>
                <ProcessInstanceTimeline
                  ref="timeline"
                  :activity-nodes="activityNodes"
                />
              </el-card>
            </el-col>
          </el-row>
        </el-tab-pane>

        <el-tab-pane
          label="流程图"
          name="diagram"
          lazy
        >
          <ProcessInstanceSimpleViewer
            v-if="isSimpleModel"
            :loading="processInstanceLoading"
            :model-view="processModelView"
            :tasks="taskList"
            :process-instance="processInstance"
          />
          <ProcessInstanceBpmnViewer
            v-else
            :loading="processInstanceLoading"
            :model-view="processModelView"
            :activity-nodes="activityNodes"
            :tasks="taskList"
            :process-instance="processInstance"
          />
        </el-tab-pane>

        <el-tab-pane
          label="流转记录"
          name="record"
        >
          <ProcessInstanceTaskList
            :id="currentId"
            ref="taskList"
            :loading="processInstanceLoading"
          />
        </el-tab-pane>
        <el-tab-pane
          label="流程评论"
          name="comment"
        >
          <ProcessInstanceCommentList
            :id="currentId"
            ref="commentList"
            :loading="processInstanceLoading"
          />
        </el-tab-pane>
      </el-tabs>

      <ProcessInstanceOperationButton
        v-show="!revisionTaskId"
        ref="operationButton"
        :process-instance="processInstance"
        :process-definition="processDefinition"
        :user-options="userOptions"
        :normal-form="detailForm"
        :normal-form-api="fApi"
        :writable-fields="writableFields"
        @success="refresh"
      />
      <el-button
        v-if="revisionTaskId"
        v-hasPermi="['bpm:task:update', 'bpm:process-instance:query']"
        type="primary"
        :loading="resubmitLoading"
        @click="handleResubmit"
      >重新提交</el-button>
    </el-card>

    <PrintDialog ref="printDialog" />
  </div>
</template>

<script>
import { BpmModelFormType, BpmModelType } from '@/utils/constants'
import { resubmitTask } from '@/api/bpm/task'
import { checkPermi } from '@/utils/permission'
import { applySubFormsPermission } from '@/components/SimpleProcessDesignerV2/src/formPermission'
import { setConfAndFields2 } from '@/utils/formCreate'
import { FieldPermissionType } from '@/components/SimpleProcessDesignerV2/src/consts'
import {
  getApprovalDetail,
  getProcessInstanceBpmnModelView
} from '@/api/bpm/processInstance'
import { getSimpleUserList } from '@/api/system/user'
import ProcessInstanceTimeline from './ProcessInstanceTimeline.vue'
import ProcessInstanceBpmnViewer from './ProcessInstanceBpmnViewer.vue'
import ProcessInstanceSimpleViewer from './ProcessInstanceSimpleViewer.vue'
import ProcessInstanceTaskList from './ProcessInstanceTaskList.vue'
import ProcessInstanceCommentList from './ProcessInstanceCommentList.vue'
import ProcessInstanceOperationButton from './ProcessInstanceOperationButton.vue'
import PrintDialog from './PrintDialog.vue'
import { setupFormCreate } from '@/components/FormCreate/setup'

// 按需安装 form-create，需在渲染表单之前
setupFormCreate()

export default {
  name: 'BpmProcessInstanceDetail',
  components: {
    ProcessInstanceTimeline,
    ProcessInstanceBpmnViewer,
    ProcessInstanceSimpleViewer,
    ProcessInstanceTaskList,
    ProcessInstanceCommentList,
    ProcessInstanceOperationButton,
    PrintDialog
  },
  props: {
    id: {
      type: [String, Number],
      default: undefined
    },
    taskId: {
      type: [String, Number],
      default: undefined
    },
    activityId: {
      type: [String, Number],
      default: undefined
    }
  },
  data() {
    return {
      BpmModelFormType,
      BpmModelType,
      activeTab: 'form',
      processInstanceLoading: false,
      processInstance: {},
      processDefinition: {},
      processModelView: {},
      activityNodes: [],
      taskList: [],
      writableFields: [],
      userOptions: [],
      formKey: 0,
      fApi: {},
      routeReloadTimer: null,
      detailRequestId: 0,
      detailForm: {
        rule: [],
        option: {
          submitBtn: false,
          resetBtn: false
        },
        value: {}
      },
      fieldsPermission: undefined,
      revisionTaskId: undefined,
      revisionId: undefined,
      resubmitLoading: false,
      BusinessFormComponent: null
    }
  },
  computed: {
    currentId() {
      return this.id !== undefined && this.id !== null && this.id !== '' ? this.id : this.$route.query.id
    },
    currentTaskId() {
      return this.taskId !== undefined && this.taskId !== null && this.taskId !== '' ? this.taskId : this.$route.query.taskId
    },
    currentActivityId() {
      return this.activityId !== undefined && this.activityId !== null && this.activityId !== '' ? this.activityId : this.$route.query.activityId
    },
    isNormalForm() {
      return Number(this.processDefinition.formType) === Number(BpmModelFormType.NORMAL)
    },
    isCustomForm() {
      return Number(this.processDefinition.formType) === Number(BpmModelFormType.CUSTOM)
    },
    startUserName() {
      const user = this.processInstance.startUser || {}
      return user.nickname || user.name || this.processInstance.startUserNickname || '-'
    },
    isSimpleModel() {
      return Number(this.processDefinition.modelType) === Number(BpmModelType.SIMPLE) ||
        Number(this.processDefinition.type) === Number(BpmModelType.SIMPLE) ||
        !!(this.processModelView && this.processModelView.simpleModel)
    }
  },
  watch: {
    // Vue Router 会复用同一个详情组件实例，仅更新 query。若不监听，
    // 从任务/抄送列表连续打开两个流程时页面会继续展示上一个实例。
    '$route.query.id': {
      handler(value, oldValue) {
        if (value !== oldValue && (this.id === undefined || this.id === null)) {
          this.reloadForRouteChange()
        }
      }
    },
    '$route.query.taskId': {
      handler(value, oldValue) {
        if (value !== oldValue && (this.taskId === undefined || this.taskId === null)) {
          this.reloadForRouteChange()
        }
      }
    },
    '$route.query.activityId': {
      handler(value, oldValue) {
        if (value !== oldValue && (this.activityId === undefined || this.activityId === null)) {
          this.reloadForRouteChange()
        }
      }
    },
    id(value, oldValue) {
      if (value !== oldValue) {
        this.reloadForRouteChange()
      }
    },
    taskId(value, oldValue) {
      if (value !== oldValue) {
        this.reloadForRouteChange()
      }
    },
    activityId(value, oldValue) {
      if (value !== oldValue) {
        this.reloadForRouteChange()
      }
    },
    activeTab(value) {
      if (value === 'comment') {
        this.$nextTick(() => {
          if (this.$refs.commentList) {
            this.$refs.commentList.getList()
          }
        })
      }
    }
  },
  created() {
    this.loadUsers()
    this.getDetail()
  },
  beforeDestroy() {
    if (this.routeReloadTimer) {
      clearTimeout(this.routeReloadTimer)
      this.routeReloadTimer = null
    }
  },
  methods: {
    // 退回后仅提交目标节点可写的字段，批次编号由审批详情返回
    async handleResubmit() {
      if (!this.revisionTaskId || !this.revisionId || this.resubmitLoading) return
      const taskId = this.revisionTaskId
      const revisionId = this.revisionId
      this.resubmitLoading = true
      try {
        if (this.isNormalForm && this.detailForm.rule.length) {
          if (!this.fApi.validate || !(await this.fApi.validate().then(result => result !== false, () => false))) {
            this.$message.warning('表单校验不通过，请先完善表单')
            return
          }
        }
        if (taskId !== this.revisionTaskId || revisionId !== this.revisionId) return
        const variables = {}
        this.writableFields.forEach(field => {
          variables[field] = this.fApi.getValue(field)
        })
        await resubmitTask({ taskId, revisionId, variables })
        if (taskId !== this.revisionTaskId || revisionId !== this.revisionId) return
        this.$message.success('重新提交成功，等待审批人继续审批')
        if (!checkPermi(['bpm:process-instance:query'])) {
          this.$tab.closeOpenPage({ name: 'BpmTodoTask' })
          return
        }
        this.refresh()
      } finally {
        this.resubmitLoading = false
      }
    },
    async loadUsers() {
      const response = await getSimpleUserList()
      this.userOptions = response.data
    },
    async getDetail() {
      this.revisionTaskId = undefined
      this.revisionId = undefined
      const requestId = ++this.detailRequestId
      const instanceId = this.currentId
      if (!instanceId) {
        this.$message.error('未传递流程实例编号')
        return
      }
      // Clear the previous task while the two detail requests are in flight;
      // otherwise a refresh can briefly leave an old approval button active
      // against the newly selected process instance.
      if (this.$refs.operationButton && this.$refs.operationButton.loadTodoTask) {
        this.$refs.operationButton.loadTodoTask(null)
      }
      if (this.$refs.timeline && this.$refs.timeline.resetCustomApproveUsers) {
        this.$refs.timeline.resetCustomApproveUsers()
      }
      this.processInstanceLoading = true
      try {
        await Promise.all([
          this.getApprovalDetail(instanceId, requestId),
          this.getProcessModelView(instanceId, requestId)
        ])
      } finally {
        if (requestId === this.detailRequestId) {
          this.processInstanceLoading = false
        }
      }
    },
    reloadForRouteChange() {
      if (this.routeReloadTimer) {
        clearTimeout(this.routeReloadTimer)
      }
      this.routeReloadTimer = setTimeout(() => {
        this.routeReloadTimer = null
        this.activeTab = 'form'
        this.processInstance = {}
        this.processDefinition = {}
        this.processModelView = {}
        this.activityNodes = []
        this.taskList = []
        this.writableFields = []
        this.detailForm = {
          rule: [],
          option: {
            submitBtn: false,
            resetBtn: false
          },
          value: {}
        }
        this.fApi = {}
        this.BusinessFormComponent = null
        if (this.$refs.operationButton && this.$refs.operationButton.loadTodoTask) {
          this.$refs.operationButton.loadTodoTask(null)
        }
        if (this.$refs.timeline && this.$refs.timeline.resetCustomApproveUsers) {
          this.$refs.timeline.resetCustomApproveUsers()
        }
        this.getDetail()
      }, 0)
    },
    async getApprovalDetail(instanceId = this.currentId, requestId = this.detailRequestId) {
      const response = await getApprovalDetail({
        processInstanceId: instanceId,
        taskId: this.currentTaskId,
        activityId: this.currentActivityId
      })
      const data = response.data
      if (requestId !== this.detailRequestId || instanceId !== this.currentId) {
        return
      }
      if (!data) {
        this.$message.error('查询不到审批详情信息')
        return
      }
      this.fieldsPermission = data.formFieldsPermission
      this.revisionTaskId = data.revisionTaskId
      this.revisionId = data.revisionId
      this.processInstance = data.processInstance || {}
      this.processDefinition = data.processDefinition || {}
      this.activityNodes = data.activityNodes || []
      this.writableFields = []
      this.taskList = []
      this.activityNodes.forEach((node) => {
        if (node.tasks && node.tasks.length) {
          this.taskList = this.taskList.concat(node.tasks)
        }
      })
      this.initForm(data)
      this.$nextTick(() => {
        if (requestId === this.detailRequestId && instanceId === this.currentId && this.$refs.operationButton) {
          this.$refs.operationButton.loadTodoTask(data.todoTask)
        }
      })
    },
    initForm(data) {
      this.formKey += 1
      // Clear the previous instance's form/component before applying the new
      // definition.  Router reuse can switch from a normal form to a custom
      // form (or an empty form), where otherwise stale controls remain visible.
      this.detailForm.rule = []
      this.detailForm.value = {}
      this.fApi = {}
      this.BusinessFormComponent = null
      if (this.isNormalForm) {
        if (this.processDefinition.formConf && this.processDefinition.formFields) {
          setConfAndFields2(
            this.detailForm,
            this.processDefinition.formConf,
            this.processDefinition.formFields,
            this.processInstance.formVariables || {}
          )
          applySubFormsPermission(this.detailForm.rule, data.formFieldsPermission)
          this.detailForm.option.submitBtn = false
          this.detailForm.option.resetBtn = false
          this.$nextTick(() => {
            if (this.fApi && this.fApi.setValue) {
              this.fApi.setValue(this.processInstance.formVariables || {})
            }
            if (this.fApi && this.fApi.disabled) {
              this.fApi.disabled(true)
            }
            this.applyFormFieldsPermission(data.formFieldsPermission)
          })
        }
      } else if (this.isCustomForm && this.processDefinition.formCustomViewPath) {
        this.BusinessFormComponent = this.loadBusinessComponent(this.processDefinition.formCustomViewPath)
      }
    },
    applyFormFieldsPermission(formFieldsPermission) {
      if (!formFieldsPermission || !this.fApi) {
        return
      }
      Object.keys(formFieldsPermission).forEach((field) => {
        if (!field.includes('.')) this.setFieldPermission(field, formFieldsPermission[field])
      })
    },
    setFieldPermission(field, permission) {
      if (!this.fApi) {
        return
      }
      if (permission === FieldPermissionType.READ) {
        this.fApi.disabled && this.fApi.disabled(true, field)
        this.clearFieldValidate(field)
      } else if (permission === FieldPermissionType.WRITE) {
        if (this.fApi.getRule?.(field)?.hidden) return
        this.fApi.disabled && this.fApi.disabled(false, field)
        this.fApi.hidden && this.fApi.hidden(false, field)
        this.writableFields.push(field)
      } else if (permission === FieldPermissionType.NONE) {
        this.fApi.hidden && this.fApi.hidden(true, field)
        this.clearFieldValidate(field)
      }
    },
    clearFieldValidate(field) {
      try {
        if (this.fApi.updateValidate) {
          this.fApi.updateValidate(field, [], false)
        }
        const rule = this.fApi.getRule && this.fApi.getRule(field)
        if (rule) {
          this.$set(rule, '$required', false)
          if (rule.validate) {
            this.$set(rule, 'validate', [])
          }
        }
      } catch (e) {
        // Different form-create field types expose validation cleanup differently.
      }
    },
    loadBusinessComponent(path) {
      const normalized = String(path || '').replace(/^\/+/, '').replace(/^src\/views\//, '').replace(/^views\//, '')
      if (!normalized) {
        return null
      }
      return (resolve) => {
        try {
          require([`@/views/${normalized}`], resolve)
        } catch (e) {
          resolve({
            render: (h) => h('el-alert', {
              props: {
                type: 'warning',
                title: '业务表单组件加载失败',
                closable: false
              }
            })
          })
        }
      }
    },
    async getProcessModelView(instanceId = this.currentId, requestId = this.detailRequestId) {
      const response = await getProcessInstanceBpmnModelView(instanceId)
      if (requestId === this.detailRequestId && instanceId === this.currentId) {
        this.processModelView = response.data
      }
    },
    refresh() {
      this.getDetail()
      if (this.$refs.taskList) {
        this.$refs.taskList.getList()
      }
      if (this.$refs.commentList) {
        this.$refs.commentList.getList()
      }
    },
    handlePrint() {
      this.$refs.printDialog.open(this.currentId, this.fieldsPermission)
    }
  }
}
</script>

<style scoped>
.detail-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 12px;
}

.detail-id {
  color: #909399;
  font-size: 13px;
}

.detail-title {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 6px;
  font-size: 22px;
  font-weight: 600;
}

.detail-meta {
  display: flex;
  gap: 18px;
  margin-top: 8px;
  color: #606266;
}
</style>
