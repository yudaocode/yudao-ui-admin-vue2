<!-- MES 甘特图编辑 -->
<template>
  <div class="app-container">
    <doc-alert
      title="【生产】生产排产、工序流转卡"
      url="https://doc.iocoder.cn/mes/pro/schedule-card/"
    />
    <el-card shadow="never">
      <div class="toolbar">
        <span class="hint">可直接拖拽/拉伸任务条，或双击编辑开始时间和时长，修改后点击“批量保存”</span>
        <div>
          <el-badge
            :value="pendingCount"
            :hidden="pendingCount === 0"
            class="save-badge"
          >
            <el-button
              type="primary"
              :loading="formLoading"
              :disabled="pendingCount === 0"
              @click="handleSave"
            >批量保存</el-button>
          </el-badge>
          <el-button @click="handleRefresh">刷新</el-button>
        </div>
      </div>
      <gantt-chart
        :tasks="taskList"
        :readonly="false"
        :height="ganttHeight"
        @task-update="handleTaskUpdate"
      />
    </el-card>
  </div>
</template>

<script>
import { ProWorkOrderApi } from '@/api/mes/pro/workorder'
import { MesProTaskStatusEnum, MesProWorkOrderStatusEnum, MesProWorkOrderTypeEnum } from '@/views/mes/utils/constants'
import { ProTaskApi } from '@/api/mes/pro/task'
import GanttChart from '../components/GanttChart.vue'

export default {
  name: 'MesProTaskGanttEdit',
  components: { GanttChart },
  data() {
    return {
      formLoading: false,
      taskList: [],
      pendingChanges: new Map()
    }
  },
  computed: {
    pendingCount() {
      return this.pendingChanges.size
    },
    ganttHeight() {
      return Math.max(window.innerHeight - 180, 300)
    }
  },
  created() {
    this.loadGanttData()
  },
  methods: {
    async loadGanttData() {
      const response = await ProTaskApi.getGanttTaskList({
        status: MesProWorkOrderStatusEnum.CONFIRMED,
        type: MesProWorkOrderTypeEnum.SELF
      })
      this.taskList = response.data
    },
    handleTaskUpdate(change) {
      this.pendingChanges.set(change.id, change)
      this.pendingChanges = new Map(this.pendingChanges)
    },
    async handleSave() {
      if (this.pendingChanges.size === 0) return
      this.formLoading = true
      try {
        // 保存前复核任务和所属工单，避免覆盖编辑期间已经结束的任务
        const changes = Array.from(this.pendingChanges.values())
        const checked = await Promise.all(changes.map(async change => {
          const { data: task } = await ProTaskApi.getTask(change.id)
          if (!task?.workOrderId || [MesProTaskStatusEnum.FINISHED, MesProTaskStatusEnum.CANCELED].includes(task.status)) return
          const { data: order } = await ProWorkOrderApi.getWorkOrder(task.workOrderId)
          if (order?.status === MesProWorkOrderStatusEnum.CONFIRMED && order.type === MesProWorkOrderTypeEnum.SELF) return change
        }))
        const updates = checked.filter(Boolean)
        if (!updates.length) {
          this.$modal.msgWarning('任务已结束或所属工单不可排产，不能调整')
          return await this.handleRefresh()
        }
        await Promise.all(updates.map(change => ProTaskApi.updateTask({
          id: change.id,
          startTime: change.startTime,
          endTime: change.endTime,
          duration: change.duration
        })))
        const skipped = changes.length - updates.length
        this.$modal.msgSuccess(skipped ? `已保存 ${updates.length} 条，跳过 ${skipped} 条不可排产任务` : `已保存 ${updates.length} 条修改`)
        this.pendingChanges = new Map()
        await this.loadGanttData()
      } finally {
        this.formLoading = false
      }
    },
    async handleRefresh() {
      this.pendingChanges = new Map()
      await this.loadGanttData()
    }
  }
}
</script>

<style scoped>
.toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.hint { color: #909399; font-size: 14px; }
.save-badge { margin-right: 10px; }
</style>
