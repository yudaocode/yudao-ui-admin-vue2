<template>
  <el-card v-loading="busy">
    <div class="toolbar">
      <el-button
        size="small"
        @click="run('planStoryboardList')"
      >规划分镜</el-button>
      <el-button
        size="small"
        @click="run('generateStoryboardList')"
      >重新生成分镜</el-button>
      <el-button
        size="small"
        @click="run('generatePhotographyRules')"
      >摄影规则</el-button>
      <el-button
        size="small"
        @click="run('generateActingNotes')"
      >表演指导</el-button>
      <el-button
        size="small"
        @click="run('planFrameList')"
      >规划关键帧</el-button>
      <el-button
        size="small"
        @click="$emit('refresh')"
      >刷新</el-button>
    </div>
    <el-select
      v-model="imageModelId"
      placeholder="关键帧绘画模型"
      filterable
    >
      <el-option
        v-for="model in imageModels"
        :key="model.id"
        :label="model.name"
        :value="model.id"
      />
    </el-select>
    <el-button
      :disabled="!imageModelId || detail.project.status === 20"
      @click="openTool('批量生成关键帧')"
    >
      批量生成关键帧
    </el-button>
    <el-button
      :disabled="!modelId || detail.project.status === 20"
      @click="batchVideo"
    >
      批量生成视频
    </el-button>
    <el-button @click="openTool('动作参考')">动作参考</el-button>
    <el-table
      row-key="id"
      :data="rows"
      @selection-change="selected = $event.map((item) => item.id)"
    >
      <el-table-column
        type="selection"
        reserve-selection
        width="45"
        :selectable="(row) => !!row.videoUrl"
      />
      <el-table-column
        label="序号"
        prop="sceneNo"
        width="75"
      />
      <el-table-column
        label="镜头"
        prop="title"
      />
      <el-table-column
        label="画面"
        prop="sceneText"
      />
      <el-table-column
        label="台词与画面"
        width="220"
      >
        <template slot-scope="{ row }">
          <video
            v-if="row.videoUrl"
            controls
            :src="row.videoUrl"
            width="190"
          />
          <span v-else>{{ row.videoPrompt }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="关键帧"
        width="140"
      >
        <template slot-scope="{ row }">
          <el-image
            v-if="frames[row.id] && frames[row.id].imageUrl"
            :src="frames[row.id].imageUrl"
            style="width: 120px"
            :preview-src-list="[frames[row.id].imageUrl]"
          />
          <span v-if="frames[row.id] && isDramaRunning(frames[row.id].status)">生成中</span>
          <span v-else-if="frames[row.id] && frames[row.id].errorMessage">
            {{ frames[row.id].errorMessage }}
          </span>
          <el-button
            type="text"
            :disabled="
              !imageModelId ||
                detail.project.status === 20 ||
                !!(frames[row.id] && isDramaRunning(frames[row.id].status))
            "
            @click="generateFrame(row)"
          >
            生成关键帧
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="视频状态">
        <template slot-scope="{ row }">
          <span v-if="isDramaRunning(row.videoStatus)">生成中</span>
          <span v-else-if="row.videoStatus === 50">{{ row.errorMessage || '生成失败' }}</span>
          <span v-else>{{ row.videoUrl ? '已完成' : '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作">
        <template slot-scope="{ row }">
          <el-button
            type="text"
            @click="open(row)"
          >编辑</el-button>
          <el-button
            type="text"
            :disabled="!modelId || isDramaRunning(row.videoStatus) || detail.project.status === 20"
            @click="generateVideo(row)"
          >
            生成视频
          </el-button>
          <el-button
            type="text"
            @click="$refs.submissions.open(row)"
          >提交记录</el-button>
          <el-button
            type="text"
            @click="openTool('镜头声音', row)"
          >镜头声音</el-button>
          <el-button
            type="text"
            :disabled="isDramaRunning(row.videoStatus)"
            @click="openTool('导入视频', row)"
          >
            导入视频
          </el-button>
          <el-button
            v-if="row.continuity && row.continuity.materialUrls && row.continuity.materialUrls.length"
            type="text"
            :disabled="isDramaRunning(row.videoStatus)"
            @click="renderMaterial(row)"
          >
            素材成片
          </el-button>
          <el-button
            v-if="rows[0].id !== row.id"
            type="text"
            :disabled="isDramaRunning(row.videoStatus)"
            @click="useLastFrame(row)"
          >
            承接上一镜
          </el-button>
          <el-button
            type="text"
            @click="remove(row)"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <div class="toolbar">
      <el-button @click="open()">新增镜头</el-button>
      <el-select
        v-model="modelId"
        placeholder="视频模型"
      >
        <el-option
          v-for="model in models"
          :key="model.id"
          :label="model.name"
          :value="model.id"
        />
      </el-select>
      <el-select
        v-if="resolutions.length"
        v-model="resolution"
        placeholder="分辨率"
      >
        <el-option
          v-for="value in resolutions"
          :key="value"
          :value="value"
          :label="value"
        />
      </el-select>
      <el-select
        v-model="aspectRatio"
        placeholder="画幅"
      >
        <el-option
          v-for="value in ['9:16', '16:9', '4:3', '3:4', '1:1', '21:9']"
          :key="value"
          :value="value"
        />
      </el-select>
      <el-select v-model="transitionType">
        <el-option
          v-for="(label, index) in ['无转场', '溶解', '黑场淡入淡出', '滑动']"
          :key="label"
          :label="label"
          :value="index"
        />
      </el-select>
      <el-input-number
        v-if="transitionType"
        v-model="duration"
        :min="0.1"
        :max="3"
        :step="0.1"
        :precision="1"
      />
      <el-input
        v-model="watermark"
        placeholder="水印文字"
      />
      <el-button
        type="primary"
        :disabled="selected.length < 2 || isDramaRunning(detail.project.composeStatus)"
        @click="compose"
      >
        合成选中镜头
      </el-button>
    </div>
    <el-alert
      v-if="isDramaRunning(detail.project.composeStatus)"
      title="成片合成中"
      type="info"
      :closable="false"
    />
    <el-alert
      v-if="detail.project.composeStatus === 50"
      :title="detail.project.composeErrorMessage || '成片合成失败'"
      type="error"
      :closable="false"
    />
    <video
      v-if="detail.project.composeFileUrl"
      :src="detail.project.composeFileUrl"
      controls
      width="480"
    />
    <el-dialog
      ref="toolDialog"
      :title="tool"
      :visible.sync="toolVisible"
      width="540px"
      append-to-body
      @close="pauseTool"
    >
      <div
        v-if="toolVisible"
        v-loading="busy"
      >
        <template v-if="tool === '批量生成关键帧'">
          镜头序号
          <el-input-number
            v-model="startSceneNo"
            :min="1"
            :precision="0"
          />
          至
          <el-input-number
            v-model="endSceneNo"
            :min="startSceneNo"
            :precision="0"
          />
        </template>
        <template v-else-if="tool === '镜头声音'">
          <el-select
            v-model="speakerIds"
            placeholder="留空按台词自动识别"
            multiple
            clearable
          >
            <el-option
              v-for="actor in detail.characters"
              :key="actor.id"
              :value="actor.id"
              :label="actor.name"
            />
          </el-select>
          <p
            v-for="speaker in voice.speakers"
            :key="speaker.characterId"
          >
            {{ speaker.name }} {{ speaker.voiceDescription }} {{ speaker.sampleAudioUrl ? '' : '未选用样音' }}
          </p>
          <div
            v-for="audio in voice.referenceAudios"
            :key="audio.url"
          >
            {{ audio.description }}
            <audio
              :src="audio.url"
              controls
              preload="none"
            />
          </div>
        </template>
        <template v-else>
          <template v-if="tool === '动作参考'">
            <div
              v-for="motion in detail.motionReferences"
              :key="motion.id"
            >
              {{ motion.name }}
              <el-button
                type="text"
                @click="deleteMotion(motion.id)"
              >删除参考</el-button>
            </div>
            <el-input
              v-model="motionName"
              placeholder="名称"
              maxlength="120"
            />
          </template>
          <UploadFile
            v-model="fileUrl"
            :file-type="['mp4', 'mov']"
            :file-size="tool === '动作参考' ? 100 : 200"
            :limit="1"
          />
        </template>
      </div>
      <el-button
        slot="footer"
        type="primary"
        :loading="busy"
        @click="submitTool"
      >确定</el-button>
    </el-dialog>
    <el-divider content-position="left">配乐与参考音频</el-divider>
    <el-button @click="$refs.audioForm.open()">新增音频</el-button>
    <div
      v-for="audio in placementAudios"
      :key="audio.id"
    >
      {{ audio.type === 4 ? '配乐' : '参考音频' }} · {{ audio.name }}
      <audio
        :src="audio.fileUrl"
        controls
        preload="none"
      />
      <el-button
        type="text"
        @click="$refs.audioForm.open(audio)"
      >编辑音频</el-button>
      <el-button
        type="text"
        @click="deleteAudio(audio.id)"
      >删除音频</el-button>
    </div>
    <AudioForm
      ref="audioForm"
      :detail="detail"
      @success="$emit('refresh')"
    />
    <video-submission-dialog
      ref="submissions"
      :rows="rows"
      @refresh="$emit('refresh')"
    />
    <el-dialog
      :title="planning ? '审阅分镜' : '编辑镜头'"
      :visible.sync="visible"
      append-to-body
    >
      <el-form
        v-for="(item, index) in drafts"
        :key="index"
        label-width="90px"
      >
        <el-form-item label="序号">
          <el-input-number
            v-model="item.sceneNo"
            :min="1"
            :precision="0"
          />
        </el-form-item>
        <el-form-item label="名称"><el-input v-model="item.title" /></el-form-item>
        <el-form-item label="画面"><el-input
          v-model="item.sceneText"
          type="textarea"
        /></el-form-item>
        <el-form-item label="视频提示词">
          <el-input
            v-model="item.videoPrompt"
            type="textarea"
          />
        </el-form-item>
        <template v-if="!planning">
          <el-form-item label="动作参考">
            <el-select
              v-model="continuity.referenceVideoUrls"
              multiple
              filterable
              allow-create
              default-first-option
            >
              <el-option
                v-for="motion in detail.motionReferences"
                :key="motion.id"
                :label="motion.name"
                :value="motion.fileUrl"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="素材图片">
            <UploadFile
              v-model="continuity.materialUrls"
              :file-type="['jpg', 'jpeg', 'png', 'webp']"
              :limit="10"
            />
          </el-form-item>
        </template>
        <el-form-item label="时长（秒）"><el-input-number
          v-model="item.duration"
          :min="1"
        /></el-form-item>
      </el-form>
      <el-button
        slot="footer"
        type="primary"
        :loading="busy"
        @click="save"
      >
        {{ planning ? '导入并替换当前分镜' : '保存' }}
      </el-button>
    </el-dialog>
  </el-card>
</template>
<script>
import { DramaAssetApi } from '@/api/ai/creation/drama/asset'
import AudioForm from './AudioForm.vue'
import VideoSubmissionDialog from './VideoSubmissionDialog.vue'
import { isDramaVideoModel, getDramaResolutions } from './video'
import { isDramaRunning } from '../status'
import { generateUUID } from '@/utils'
import * as api from '@/api/ai/creation/drama/script'
import { DramaStoryboardApi } from '@/api/ai/creation/drama/storyboard'
import { DramaProjectApi } from '@/api/ai/creation/drama/project'
import { ModelApi } from '@/api/ai/model'
export default {
  name: 'AiDramaStoryboardStep',
  components: { VideoSubmissionDialog, AudioForm },
  props: { detail: { type: Object, required: true }},
  data() {
    const project = this.detail.project
    return {
      busy: false,
      visible: false,
      planning: false,
      tool: '',
      toolVisible: false,
      toolRow: null,
      speakerIds: [],
      voice: {},
      motionName: '',
      fileUrl: '',
      continuity: {},
      startSceneNo: 1,
      endSceneNo: 10,
      drafts: [],
      models: [],
      imageModels: [],
      imageModelId: undefined,
      selected: [],
      modelId: undefined,
      resolution: undefined,
      aspectRatio: project.composeAspectRatio || '9:16',
      transitionType: project.composeTransitionType || 0,
      duration: project.composeTransitionDurationSeconds || 0.5,
      watermark: ''
    }
  },
  computed: {
    placementAudios() {
      return (this.detail.audios || []).filter((item) => [4, 5].includes(item.type))
    },
    resolutions() {
      return getDramaResolutions(this.models.find((item) => item.id === this.modelId))
    },
    frames() {
      const frames = {}
      for (const item of this.detail.visualAssets) {
        if (item.kind === 2 && !item.parentId) frames[item.storyboardId] = item
      }
      return frames
    },
    rows() {
      return [...(this.detail.storyboards || [])].sort((a, b) => a.sceneNo - b.sceneNo)
    },
    projectId() {
      return this.detail.project.id
    }
  },
  watch: {
    resolutions(list) {
      if (!list.includes(this.resolution)) this.resolution = list[0]
    }
  },
  async created() {
    this.models = ((await ModelApi.getModelSimpleList(4)).data || []).filter(isDramaVideoModel)
    this.modelId = this.models[0]?.id
    this.imageModels = ((await ModelApi.getModelSimpleList(2)).data || []).filter(
      (item) => item.platform !== 'MIDJOURNEY'
    )
    this.imageModelId = this.imageModels[0]?.id
  },
  deactivated() {
    this.pauseMedia()
  },
  beforeDestroy() {
    this.pauseMedia()
  },
  methods: {
    pauseTool() {
      this.$refs.toolDialog?.$el.querySelectorAll('audio').forEach((media) => media.pause())
    },
    pauseMedia() {
      this.pauseTool()
      this.$el.querySelectorAll('audio,video').forEach((media) => media.pause())
    },
    isDramaRunning,
    async openTool(tool, row) {
      if (this.busy) return
      this.tool = tool
      this.toolRow = row
      this.motionName = ''
      this.fileUrl = ''
      if (tool === '镜头声音') {
        this.busy = true
        try {
          const { data } = await DramaStoryboardApi.getStoryboardVoice(row.id)
          if (!data) return this.$message.warning('未获取到镜头声音')
          this.voice = data
          this.speakerIds = data.explicit ? (data.speakers || []).map((item) => item.characterId) : []
        } finally {
          this.busy = false
        }
      }
      this.toolVisible = true
    },
    async submitTool() {
      if (this.tool === '批量生成关键帧') {
        if (!this.startSceneNo || !this.endSceneNo || this.startSceneNo > this.endSceneNo) {
          return this.$message.warning('请填写镜头范围')
        }
        return this.submitAction(() =>
          DramaStoryboardApi.generateStoryboardFrameBatch({
            projectId: this.projectId,
            modelId: this.imageModelId,
            startSceneNo: this.startSceneNo,
            endSceneNo: this.endSceneNo
          })
        )
      }
      if (this.tool === '镜头声音') {
        return this.submitAction(() =>
          DramaStoryboardApi.updateStoryboardSpeakers(
            this.toolRow.id,
            this.speakerIds.length ? this.speakerIds : undefined
          )
        )
      }
      if (!this.fileUrl) return this.$message.warning('请上传视频')
      if (this.tool === '动作参考') {
        if (!this.motionName.trim()) return this.$message.warning('请填写名称')
        return this.submitAction(() =>
          DramaAssetApi.createMotionReference({
            projectId: this.projectId,
            name: this.motionName,
            fileUrl: this.fileUrl
          })
        )
      }
      return this.submitAction(() => DramaStoryboardApi.importStoryboardVideo(this.toolRow.id, this.fileUrl))
    },
    async deleteAudio(id) {
      if (await this.$confirm('确认删除该音频？').catch(() => false)) {
        return this.submitAction(() => DramaAssetApi.deleteAudio(id))
      }
    },
    async deleteMotion(id) {
      if (await this.$confirm('确认删除该动作参考？').catch(() => false)) {
        return this.submitAction(() => DramaAssetApi.deleteMotionReference(id))
      }
    },
    async batchVideo() {
      if (await this.$confirm('确认批量生成未生成或已失败的镜头视频？').catch(() => false)) {
        return this.submitAction(() =>
          DramaStoryboardApi.generateStoryboardVideoBatch(this.projectId, this.modelId, this.resolution)
        )
      }
    },
    async renderMaterial(row) {
      if (await this.$confirm('确认将本镜的素材图片渲染成视频？').catch(() => false)) {
        return this.submitAction(() => DramaStoryboardApi.renderStoryboardMaterial(row.id))
      }
    },
    async useLastFrame(row) {
      return this.submitAction(() => DramaStoryboardApi.usePreviousLastFrame(row.id))
    },
    async submitAction(action) {
      if (this.busy) return
      this.busy = true
      try {
        const { data } = await action()
        this.$message.success(
          typeof data === 'number' && this.tool !== '动作参考' ? '已提交 ' + data + ' 个镜头' : '操作成功'
        )
        this.toolVisible = false
      } finally {
        this.busy = false
        this.$emit('refresh')
      }
    },
    async run(action) {
      if (!this.detail.script?.id) return this.$message.warning('请先保存剧本')
      const scriptId = this.detail.script.id
      if (
        !(await this.$confirm(
          action === 'generateStoryboardList'
            ? '此操作将替换当前剧本的分镜，确定继续？'
            : '确认调用模型生成？'
        ).catch(() => false))
      ) {
        return
      }
      this.busy = true
      try {
        const { data } = await api[action]({ projectId: this.projectId })
        if (action === 'planStoryboardList') {
          if (!Array.isArray(data) || !data.length) return this.$message.warning('未生成分镜')
          this.planning = true
          this.drafts = data
          this.sourceScriptId = scriptId
          this.visible = true
        } else this.$emit('refresh')
      } finally {
        this.busy = false
      }
    },
    open(row) {
      this.continuity = JSON.parse(JSON.stringify(row?.continuity || {}))
      if (!this.continuity.materialUrls) this.$set(this.continuity, 'materialUrls', [])
      this.planning = false
      this.drafts = [row ? { ...row } : { projectId: this.projectId, sceneNo: this.rows.length + 1 }]
      this.visible = true
    },
    async save() {
      if (this.busy) return
      this.busy = true
      try {
        if (this.planning) {
          if (!(await this.$confirm('确认覆盖当前分镜？').catch(() => false))) return
          await api.importStoryboards({
            projectId: this.projectId,
            scriptId: this.sourceScriptId,
            storyboards: this.drafts
          })
        } else {
          const row = { ...this.drafts[0], continuity: this.continuity }
          await (row.id ? DramaStoryboardApi.updateStoryboard : DramaStoryboardApi.createStoryboard)(row)
        }
        this.visible = false
        this.$emit('refresh')
      } finally {
        this.busy = false
      }
    },
    async remove(row) {
      if (!(await this.$confirm('确认删除该镜头？').catch(() => false))) return
      await DramaStoryboardApi.deleteStoryboard(row.id)
      this.$emit('refresh')
    },
    async generateFrame(row) {
      if (
        this.busy ||
        !this.imageModelId ||
        this.detail.project.status === 20 ||
        isDramaRunning(this.frames[row.id]?.status)
      ) {
        return
      }
      this.busy = true
      try {
        await DramaStoryboardApi.generateStoryboardFrame(row.id, this.imageModelId)
        this.$message.success('已提交关键帧任务')
      } finally {
        this.busy = false
        this.$emit('refresh')
      }
    },
    async generateVideo(row) {
      if (this.busy || isDramaRunning(row.videoStatus) || this.detail.project.status === 20) return
      this.busy = true
      try {
        await DramaStoryboardApi.generateStoryboardVideo(
          row.id,
          this.modelId,
          this.resolution,
          generateUUID()
        )
        this.$message.success('已提交视频任务')
      } finally {
        this.$emit('refresh')
        this.busy = false
      }
    },
    async compose() {
      if (this.busy || isDramaRunning(this.detail.project.composeStatus)) return
      const storyboardIds = this.rows
        .filter((item) => item.videoUrl && this.selected.includes(item.id))
        .map((item) => item.id)
      if (storyboardIds.length < 2) return
      this.busy = true
      try {
        await DramaProjectApi.composeProject({
          projectId: this.projectId,
          storyboardIds,
          aspectRatio: this.aspectRatio,
          transitionType: this.transitionType,
          transitionDuration: this.transitionType ? this.duration : undefined,
          watermarkText: this.watermark || undefined
        })
        this.$message.success('已提交合成任务')
      } finally {
        this.$emit('refresh')
        this.busy = false
      }
    }
  }
}
</script>
<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin: 12px 0;
}
.toolbar .el-input,
.toolbar .el-select {
  width: 170px;
}
</style>
