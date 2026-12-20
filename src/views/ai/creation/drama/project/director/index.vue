<template>
  <el-dialog
    title="3D 导演"
    :visible.sync="visible"
    append-to-body
    width="85%"
    :before-close="close"
    @close="release"
  >
    <div
      v-if="visible"
      v-loading="busy"
    >
      <el-button @click="sample">加载示例</el-button>
      <el-select v-model="kind">
        <el-option
          v-for="(label, key) in kinds"
          :key="key"
          :label="label"
          :value="key"
        />
      </el-select>
      <el-button @click="add">添加对象</el-button>
      <el-button
        type="primary"
        @click="save"
      >保存导演工程</el-button>
      <el-button
        v-if="rendererReady"
        @click="capture"
      >导出当前帧</el-button>
      <el-button
        v-if="rendererReady"
        @click="exportVideo"
      >
        {{ exporting ? '取消导出 ' + progress + '%' : '导出 MP4' }}
      </el-button>
      <el-checkbox
        v-if="rendererReady"
        v-model="guides"
        @change="renderFrame"
      >辅助线</el-checkbox>
      <div
        ref="stage"
        class="stage"
      />
      <el-alert
        v-if="error"
        type="warning"
        :title="error"
        :closable="false"
      />
      <div v-if="keyData">
        <span>当前帧位置</span>
        <el-input-number
          v-for="(_, i) in keyData.position"
          :key="i"
          v-model="keyData.position[i]"
          :step="0.1"
          :precision="2"
          size="mini"
          @change="record"
        />
        <el-select
          v-if="selected !== 'camera'"
          v-model="keyData.action"
          @change="record"
        >
          <el-option
            v-for="(label, key) in actions"
            :key="key"
            :label="label"
            :value="key"
          />
        </el-select>
      </div>
      <director-timeline
        :document="doc"
        :frame="frame"
        :playing="!!timer"
        :selected="selected"
        @select="select"
        @seek="seek"
        @play="play"
        @add-key="record"
      />
    </div>
  </el-dialog>
</template>
<script>
import { saveAs } from 'file-saver'
import { DramaCanvasApi } from '@/api/ai/creation/drama/canvas'
import {
  emptyDirector,
  validateDirector,
  newDirectorObject,
  sampleDirector,
  directorKinds,
  directorActions,
  objectAt,
  cameraAt,
  upsertKey,
  totalFrames
} from './director'
import {
  createDirectorWorld,
  applyDirectorFrame,
  directorRenderer,
  disposeDirectorWorld
} from './director-scene'
import DirectorTimeline from './DirectorTimeline'
export default {
  name: 'AiDramaDirector',
  components: { DirectorTimeline },
  data() {
    return {
      visible: false,
      busy: false,
      rendererReady: false,
      guides: true,
      error: '',
      doc: emptyDirector(),
      frame: 0,
      selected: 'camera',
      kind: 'actor',
      kinds: directorKinds,
      actions: directorActions,
      keyData: null,
      exporting: false,
      progress: 0,
      timer: null
    }
  },
  deactivated() {
    this.visible = false
    this.release()
  },
  beforeDestroy() {
    this.release()
  },
  methods: {
    /** 复制的节点首次打开时以来源工程为初稿，保存仍使用目标节点的修订号 */
    async open(projectId, nodeId, sourceNodeId) {
      if (this.busy || this.visible) return
      this.release()
      this.busy = true
      try {
        const { data } = await DramaCanvasApi.getDirector(projectId, nodeId)
        if (!data || data.revision == null) return this.$message.error('未读取到导演工程版本')
        let document = data.document
        if (!document && sourceNodeId) {
          const source = await DramaCanvasApi.getDirector(projectId, sourceNodeId)
          document = source.data?.document
        }
        if (this._isDestroyed || this._inactive) return
        this.meta = { projectId, nodeId, revision: data.revision }
        this.doc = document ? validateDirector(document) : emptyDirector()
        this.baseline = !data.document && document ? '' : JSON.stringify(this.doc)
      } catch (e) {
        return this.$message.error(e.message || '加载导演工程失败')
      } finally {
        this.busy = false
      }
      this.visible = true
      this.error = ''
      this.selected = 'camera'
      this.frame = 0
      await this.$nextTick()
      if (!this.visible || !this.$refs.stage) return
      try {
        this.renderer = directorRenderer()
        this.$refs.stage.appendChild(this.renderer.domElement)
        this.rendererReady = true
      } catch {
        this.error = '当前浏览器无法启动 WebGL，请开启硬件加速'
      }
      this.rebuild()
    },
    dirty() {
      return this.visible && JSON.stringify(this.doc) !== this.baseline
    },
    async close(done) {
      if (this.busy) return
      if (
        this.dirty() &&
        !(await this.$confirm('放弃未保存的导演工程？')
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      done()
    },
    release() {
      this.exportController?.abort()
      this.exportController = null
      this.exporting = false
      this.stop()
      if (this.world) disposeDirectorWorld(this.world)
      this.world = null
      if (this.renderer) {
        this.renderer.domElement.remove()
        this.renderer.dispose()
        this.renderer.forceContextLoss()
        this.renderer = null
      }
      this.rendererReady = false
    },
    async sample() {
      if (
        !(await this.$confirm('用示例替换当前场景？')
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      this.stop()
      this.doc = sampleDirector()
      this.selected = 'camera'
      this.frame = 0
      this.rebuild()
    },
    add() {
      const item = newDirectorObject(this.kind, this.doc.objects.length)
      this.doc.objects.push(item)
      this.selected = item.id
      this.rebuild()
    },
    rebuild() {
      if (this.world) disposeDirectorWorld(this.world)
      this.world = createDirectorWorld(this.doc)
      // 预演使用摄影机视角，隐藏摄影机自身的模型
      this.world.cameraMarker.visible = false
      if (this.renderer) {
        this.renderer.setSize(Math.round(420 * this.world.camera.aspect), 420)
      }
      this.seek(this.frame)
    },
    select(id) {
      this.selected = id
      this.seek(this.frame)
    },
    seek(frame) {
      this.frame = Math.max(0, Math.min(frame, totalFrames(this.doc) - 1))
      const object = this.doc.objects.find((item) => item.id === this.selected)
      const key = object ? objectAt(object, this.frame) : cameraAt(this.doc, this.frame)
      this.keyData = JSON.parse(JSON.stringify({ ...key, frame: this.frame }))
      if (!this.renderer || !this.world) return
      applyDirectorFrame(this.world, this.doc, this.frame)
      this.renderFrame()
    },
    renderFrame() {
      this.world.guides.visible = this.guides
      this.renderer.render(this.world.scene, this.world.camera)
    },
    record() {
      this.stop()
      if (!this.keyData.position.every(Number.isFinite)) return
      const target = this.doc.objects.find((item) => item.id === this.selected) || this.doc.camera
      target.keys = upsertKey(target.keys, JSON.parse(JSON.stringify(this.keyData)))
      this.rebuild()
    },
    stop() {
      clearInterval(this.timer)
      this.timer = null
    },
    play() {
      if (this.timer) return this.stop()
      if (this.frame === totalFrames(this.doc) - 1) this.seek(0)
      this.timer = setInterval(() => {
        if (this.frame >= totalFrames(this.doc) - 1) this.stop()
        else this.seek(this.frame + 1)
      }, 1000 / this.doc.fps)
    },
    capture() {
      const frame = this.frame
      try {
        this.world.guides.visible = false
        this.renderer.render(this.world.scene, this.world.camera)
        this.renderer.domElement.toBlob((blob) => {
          if (blob) saveAs(blob, '预演-' + frame + '.png')
        })
      } finally {
        this.renderFrame()
      }
    },
    async exportVideo() {
      if (this.exporting) return this.exportController.abort()
      this.stop()
      this.exporting = true
      this.progress = 0
      const controller = new AbortController()
      this.exportController = controller
      const doc = JSON.parse(JSON.stringify(this.doc))
      try {
        const { exportDirectorVideo } = await import('./director-export')
        if (controller.signal.aborted) return
        const blob = await exportDirectorVideo(
          doc,
          (value) => {
            if (!controller.signal.aborted) this.progress = Math.round(value * 100)
          },
          controller.signal
        )
        if (!controller.signal.aborted) saveAs(blob, '白模预演.mp4')
      } catch (error) {
        if (!controller.signal.aborted) this.$message.error(error.message || '请确认浏览器支持 H.264 编码')
      } finally {
        if (this.exportController === controller) {
          this.exporting = false
          this.exportController = null
        }
      }
    },
    async save() {
      if (this.busy) return
      this.stop()
      this.busy = true
      try {
        const document = validateDirector(this.doc)
        const { data } = await DramaCanvasApi.saveDirector({ ...this.meta, document })
        if (data == null) throw new Error('未返回新修订号')
        this.meta.revision = data
        this.baseline = JSON.stringify(document)
        this.$message.success('导演工程已保存')
      } catch (e) {
        this.$message.error(e.message || '保存失败')
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
<style scoped>
.stage {
  display: flex;
  justify-content: center;
  overflow: auto;
  background: #19232d;
  margin: 12px 0;
}
</style>
