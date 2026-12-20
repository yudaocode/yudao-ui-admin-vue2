<template>
  <div class="app-container">
    <el-page-header
      content="AI 短剧项目"
      @back="goBack"
    />
    <div
      v-if="project && project.id"
      class="m-t-20"
    >
      <el-button
        v-for="(label, i) in ['故事想法', '剧本', '资产', '分镜与成片', '创作画布']"
        :key="label"
        :type="i === step ? 'primary' : 'default'"
        @click="switchStep(i)"
      >
        {{ label }}
      </el-button>
    </div>
    <DramaCanvas
      v-if="project && project.id && step === 4"
      ref="canvas"
      :project-id="project.id"
      :detail="detail"
      :refresh="refreshCanvas"
    />
    <el-steps
      v-if="step !== 4"
      :active="step"
      finish-status="success"
      simple
      class="m-t-20"
    >
      <el-step title="故事想法" />
      <el-step title="剧本" />
      <el-step title="资产" />
      <el-step title="分镜与成片" />
    </el-steps>
    <IdeaStep
      v-if="project && step === 0"
      ref="editor"
      :project="project"
      @success="handleCreated"
      @generated="reload($event, 1)"
    />
    <ScriptStep
      v-else-if="project && step === 1"
      ref="editor"
      :key="script.id"
      :project-id="project.id"
      :script="script"
      :saving="saving"
      @refresh="reload(project.id, 1)"
      @save="handleSaved"
    />
    <AssetStep
      v-if="step === 2 && detail"
      ref="editor"
      :detail="detail"
      @refresh="reload(project.id, 2)"
      @next="step = 3"
    />
    <StoryboardStep
      v-if="step === 3 && detail"
      ref="editor"
      :detail="detail"
      @refresh="reload(project.id, 3)"
    />
    <el-button
      v-if="step > 1 && step < 4"
      @click="switchStep(step - 1)"
    >上一步</el-button>
  </div>
</template>

<script>
import { hasDramaRunning, normalizeDramaDetail } from '../status'
import { DramaProjectApi } from '@/api/ai/creation/drama/project'
import { updateDramaScript } from '@/api/ai/creation/drama/script'
import IdeaStep from './IdeaStep'
import AssetStep from './AssetStep'
import StoryboardStep from './StoryboardStep'
import ScriptStep from './ScriptStep'

export default {
  name: 'AiDramaProjectForm',
  components: {
    DramaCanvas: () => import('../canvas/index.vue'),
    IdeaStep,
    ScriptStep,
    AssetStep,
    StoryboardStep
  },
  beforeRouteLeave(to, from, next) {
    this.canLeave().then((ok) => next(ok ? undefined : false))
  },
  async beforeRouteUpdate(to, from, next) {
    if (!(await this.canLeave())) return next(false)
    // 路由按 path 缓存，同一项目只切换画布参数时复用当前页面
    if (to.path === from.path && to.params.id && to.query.canvas !== from.query.canvas) {
      try {
        await this.reload(to.params.id, to.query.canvas === '1' ? 4 : undefined)
      } catch {
        // 加载失败保留当前工作区
        return next(false)
      }
    }
    next()
  },
  data() {
    return { detail: null, step: 0, project: null, script: {}, saving: false }
  },
  activated() {
    this.paused = false
    this.scheduleRefresh()
  },
  deactivated() {
    this.paused = true
    clearTimeout(this.pollTimer)
  },
  beforeDestroy() {
    this.disposed = true
    clearTimeout(this.pollTimer)
  },
  created() {
    if (this.$route.params.id) {
      this.reload(this.$route.params.id, this.$route.query.canvas === '1' ? 4 : undefined)
    } else {
      this.project = {}
    }
  },
  methods: {
    async canLeave() {
      const editor = this.$refs.editor
      if (this.saving || editor?.busy || this.$refs.canvas?.executing || this.$refs.canvas?.busy) return false
      const data = editor?.formData
      const initial = this.step === 0 ? this.project : this.script
      const changed = data && Object.keys(data).some((key) => (data[key] ?? '') !== (initial?.[key] ?? ''))
      if (!changed && !this.$refs.canvas?.dirty()) return true
      return this.$confirm('未保存的修改将丢失，确认离开？')
        .then(() => true)
        .catch(() => false)
    },
    refreshCanvas() {
      return this.reload(this.project.id, 4)
    },
    async switchStep(step) {
      if (this.step === step || !(await this.canLeave())) return
      await this.reload(this.project.id, step)
    },
    // 仅刷新异步生成结果，不重建编辑器或切换当前步骤
    scheduleRefresh(failures = 0) {
      clearTimeout(this.pollTimer)
      if (this.paused || this.disposed || !hasDramaRunning(this.detail)) return
      const detail = this.detail
      this.pollTimer = setTimeout(async() => {
        try {
          const { data } = await DramaProjectApi.getProjectDetailMy(detail.project.id, true)
          if (this.paused || this.disposed || this.detail !== detail) return
          this.setDetail(data)
        } catch {
          // 只重查详情，不重复提交生成任务
          if (this.detail === detail && failures < 2) this.scheduleRefresh(failures + 1)
        }
      }, 5000)
    },
    setDetail(data) {
      const detail = normalizeDramaDetail(data)
      if (!detail) {
        this.$message.warning('短剧项目不存在或已删除')
        return false
      }
      this.project = detail.project
      this.detail = detail
      this.scheduleRefresh()
      return true
    },
    async reload(id, step) {
      const { data } = await DramaProjectApi.getProjectDetailMy(id)
      if (this.disposed) return
      if (!this.setDetail(data)) return
      this.script = data.script || {}
      this.step =
        step ??
        (!this.script.content
          ? 0
          : data.project.status === 20
            ? 1
            : this.detail.storyboards.length
              ? 3
              : this.detail.characters.length || this.detail.locations.length
                ? 2
                : 1)
    },
    goBack() {
      this.$router.back()
    },
    handleCreated(data) {
      this.project = Object.assign({}, this.project, data)
      this.step = 1
    },
    async handleSaved({ title, outline, content }) {
      if (!this.project.id || this.saving) return
      this.saving = true
      try {
        await updateDramaScript({ ...this.script, projectId: this.project.id, title, outline, content })
        this.$message.success('保存成功')
        await this.reload(this.project.id, 2)
      } catch {
        // 请求拦截器已提示失败，保留当前剧本供重试
      } finally {
        this.saving = false
      }
    }
  }
}
</script>
