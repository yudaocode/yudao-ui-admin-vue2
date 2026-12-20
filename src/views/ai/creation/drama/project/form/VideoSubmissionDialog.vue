<template>
  <el-dialog
    title="视频提交记录"
    :visible.sync="visible"
    width="900px"
    append-to-body
    @close="pauseMedia"
  >
    <el-alert
      title="提交结果未知时，服务商可能已创建任务并计费。请先核对服务商控制台，有任务时填写任务编号，没有时确认失败后再重新生成。"
      type="info"
      :closable="false"
    />
    <el-table
      v-loading="loading"
      :data="list"
      max-height="440"
    >
      <el-table-column
        label="提交时间"
        width="155"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) }}</template>
      </el-table-column>
      <el-table-column
        label="任务编号"
        prop="taskId"
        show-overflow-tooltip
      />
      <el-table-column label="状态">
        <template slot-scope="{ row }">
          {{
            row.status === 10 && !row.taskId
              ? '结果未知'
              : row.errorMessage ||
                (isDramaRunning(row.status) ? '处理中' : row.status === 40 ? '成功' : '失败')
          }}
        </template>
      </el-table-column>
      <el-table-column
        label="视频"
        width="150"
      >
        <template slot-scope="{ row }">
          <video
            v-if="row.videoUrl"
            :src="row.videoUrl"
            controls
            preload="none"
            width="130"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="提交前的视频"
        width="150"
      >
        <template slot-scope="{ row }">
          <video
            v-if="row.previousVideo && row.previousVideo.videoUrl"
            :src="row.previousVideo.videoUrl"
            controls
            preload="none"
            width="130"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="150"
      >
        <template slot-scope="{ row }">
          <template v-if="row.status === 10 && !row.taskId">
            <el-button
              type="text"
              size="mini"
              @click="resolve(row)"
            >填写任务编号</el-button>
            <el-button
              type="text"
              size="mini"
              @click="confirmFail(row)"
            >确认失败</el-button>
          </template>
          <el-button
            v-if="row.status === 40 && row.videoUrl && row.videoUrl !== storyboard.videoUrl"
            type="text"
            size="mini"
            :disabled="isDramaRunning(storyboard.videoStatus)"
            @click="useVideo(row, false)"
          >
            使用此视频
          </el-button>
          <el-button
            v-if="
              row.previousVideo &&
                row.previousVideo.videoUrl &&
                row.previousVideo.videoUrl !== storyboard.videoUrl
            "
            type="text"
            size="mini"
            :disabled="isDramaRunning(storyboard.videoStatus)"
            @click="useVideo(row, true)"
          >
            恢复提交前
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-dialog>
</template>
<script>
import { DramaStoryboardApi } from '@/api/ai/creation/drama/storyboard'
import { isDramaRunning } from '../status'
export default {
  name: 'AiDramaVideoSubmissionDialog',
  props: { rows: { type: Array, required: true }},
  data() {
    return { visible: false, loading: false, id: null, list: [] }
  },
  computed: {
    storyboard() {
      return this.rows.find((row) => row.id === this.id) || {}
    }
  },
  beforeDestroy() {
    this.pauseMedia()
  },
  deactivated() {
    this.pauseMedia()
  },
  methods: {
    pauseMedia() {
      this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
    },
    isDramaRunning,
    async open(row) {
      if (this.loading) return
      this.id = row.id
      this.visible = true
      this.loading = true
      this.list = []
      try {
        this.list = (await DramaStoryboardApi.getVideoSubmissionList(row.id)).data || []
      } finally {
        this.loading = false
      }
    },
    async resolve(row) {
      const result = await this.$prompt('请输入在服务商控制台核对到的任务编号', '填写任务编号', {
        inputPattern: /\S/,
        inputErrorMessage: '请输入任务编号'
      }).catch(() => null)
      if (!result) return
      await this.submit(() => DramaStoryboardApi.resolveVideoSubmission(row.id, result.value.trim()))
    },
    async confirmFail(row) {
      if (
        !(await this.$modal.confirm('确认已核对服务商没有创建该任务？确认后可重新生成。').catch(() => false))
      ) {
        return
      }
      await this.submit(() => DramaStoryboardApi.confirmVideoSubmissionFail(row.id))
    },
    async useVideo(row, previous) {
      if (
        !(await this.$modal
          .confirm(previous ? '恢复为本次提交前的视频？' : '使用这次提交生成的视频？')
          .catch(() => false))
      ) {
        return
      }
      await this.submit(() => DramaStoryboardApi.useVideoSubmission(row.id, previous))
    },
    async submit(action) {
      if (this.loading) return
      this.loading = true
      try {
        await action()
        this.$message.success('操作成功')
        this.visible = false
        this.$emit('refresh')
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
