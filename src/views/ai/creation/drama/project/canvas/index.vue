<template>
  <section v-loading="busy || executing">
    <el-button
      v-for="kind in kinds"
      :key="kind"
      @click="add(kind)"
    >{{ labels[kind] }}</el-button>
    <el-button
      :disabled="!selected.length"
      @click="copy"
    >复制</el-button>
    <el-button
      :disabled="!selected.length"
      @click="group"
    >成组</el-button>
    <el-button
      :disabled="selected.length !== 2"
      @click="connect"
    >连线</el-button>
    <el-button
      :disabled="!selected.length"
      @click="remove"
    >删除</el-button>
    <el-button
      type="primary"
      :disabled="!ready"
      @click="save()"
    >保存画布</el-button>
    <div
      v-if="ready"
      class="workspace"
    >
      <div
        class="sheet"
        :style="size"
      >
        <svg
          width="100%"
          height="100%"
        >
          <line
            v-for="line in links"
            :key="line.id"
            :x1="line.a.x + 130"
            :x2="line.b.x + 130"
            :y1="line.a.y + 90"
            :y2="line.b.y + 90"
            stroke="#4384ca"
            stroke-width="3"
            @dblclick="removeEdge(line.id)"
          />
        </svg>
        <div
          v-for="node in doc.nodes"
          :key="node.id"
          class="block"
          :class="{ group: node.kind === 'group' }"
          :style="style(node)"
        >
          <header @mousedown.prevent="drag(node, $event)">{{ labels[node.kind] }} · 拖动</header>
          <el-checkbox-group v-model="selected">
            <el-checkbox :label="node.id">选中</el-checkbox>
          </el-checkbox-group>
          <el-input
            v-model="node.data.title"
            placeholder="标题"
          />
          <template v-if="node.kind !== 'group'">
            <el-input
              v-if="['text', 'script'].includes(node.kind)"
              v-model="node.data.content"
              type="textarea"
              :rows="5"
              placeholder="正文"
            />
            <el-button
              v-else-if="node.kind === 'previs'"
              @click="direct(node)"
            >打开 3D 导演</el-button>
            <template v-else>
              <el-select
                v-if="node.kind === 'image'"
                v-model="node.data.purpose"
                :disabled="!!node.data.business"
                placeholder="图片用途"
              >
                <el-option
                  v-for="item in purposes"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
              <el-input
                v-if="node.kind === 'audio'"
                v-model="node.data.voice"
                placeholder="音色标识"
                maxlength="128"
              />
              <el-select
                v-if="node.kind === 'video' && resolutions(node).length"
                v-model="node.data.resolution"
                clearable
                placeholder="分辨率（可选）"
              >
                <el-option
                  v-for="value in resolutions(node)"
                  :key="value"
                  :value="value"
                />
              </el-select>
              <el-input
                v-if="['video', 'audio'].includes(node.kind)"
                v-model="node.data.content"
                type="textarea"
                :placeholder="node.kind === 'audio' ? '样音文本' : '镜头画面'"
              />
              <el-select
                v-if="node.data.purpose !== 'frame'"
                v-model="node.data.modelId"
                placeholder="选择模型"
                clearable
                filterable
                @change="$set(node.data, 'resolution', undefined)"
              >
                <el-option
                  v-for="model in models[node.kind]"
                  :key="model.id"
                  :value="model.id"
                  :label="model.name"
                />
              </el-select>
              <el-input
                v-model="node.data.prompt"
                placeholder="提示词"
              />
              <el-input
                v-model="node.data.url"
                placeholder="资源地址"
              />
              <el-image
                v-if="node.kind === 'image' && mediaUrl(node)"
                :src="mediaUrl(node)"
                style="max-height: 90px"
              />
              <audio
                v-if="node.kind === 'audio' && mediaUrl(node)"
                controls
                :src="mediaUrl(node)"
              />
              <video
                v-if="node.kind === 'video' && mediaUrl(node)"
                controls
                :src="mediaUrl(node)"
              />
            </template>
            <template v-if="node.kind !== 'text' && node.kind !== 'previs' && node.data.purpose !== 'frame'">
              <el-input
                v-if="node.kind === 'script'"
                v-model="node.data.prompt"
                placeholder="打磨要求"
              />
              <div v-if="candidates(node).length">
                <el-button
                  v-for="(url, i) in candidates(node)"
                  :key="i"
                  size="mini"
                  @click="run(node, 'selectImage', i)"
                >
                  <el-image
                    :src="url"
                    fit="cover"
                    style="width: 40px; height: 40px"
                  />
                  选用图 {{ i + 1 }}
                </el-button>
              </div>
              <p v-if="running(node)">生成中</p>
              <p v-else-if="resource(node).errorMessage">{{ resource(node).errorMessage }}</p>
              <el-button
                type="text"
                :disabled="running(node)"
                @click="run(node, 'sync')"
              >
                保存到项目
              </el-button>
              <el-button
                type="text"
                :disabled="running(node)"
                @click="run(node, 'generate')"
              >
                {{ actions[node.kind] }}
              </el-button>
              <el-button
                v-if="node.kind === 'script'"
                type="text"
                @click="run(node, 'plan')"
              >
                拆分分镜
              </el-button>
            </template>
          </template>
        </div>
      </div>
    </div>
    <el-alert
      v-else-if="!busy"
      title="画布读取失败，已禁止覆盖保存"
      type="error"
    />
    <Director
      v-if="director"
      ref="director"
    />
  </section>
</template>
<script>
import { isDramaVideoModel, getDramaResolutions } from '../form/video'
import { generateUUID } from '@/utils'
import { ModelApi } from '@/api/ai/model'
import { isDramaRunning } from '../status'
import { executeNode } from './execution'
import Director from '../director/index.vue'
import { DramaCanvasApi } from '@/api/ai/creation/drama/canvas'
import {
  DRAMA_CANVAS_LABELS,
  DRAMA_IMAGE_PURPOSES,
  DRAMA_CANVAS_ADD_KINDS,
  emptyDramaCanvas,
  newDramaCanvasNode,
  getDramaConnectionIssue,
  removeDramaCanvasNodes,
  cloneDramaCanvasNodes,
  groupDramaCanvasNodes
} from './canvas'
export default {
  name: 'AiDramaCanvas',
  components: { Director },
  props: {
    detail: { type: Object, required: true },
    refresh: { type: Function, required: true },
    projectId: { type: [String, Number], required: true }
  },
  data() {
    return {
      kinds: DRAMA_CANVAS_ADD_KINDS,
      executing: false,
      purposes: DRAMA_IMAGE_PURPOSES,
      actions: { script: '打磨剧本', image: '生成图片', audio: '合成样音', video: '生成视频' },
      models: { image: [], video: [], audio: [] },
      labels: DRAMA_CANVAS_LABELS,
      selected: [],
      doc: emptyDramaCanvas(),
      ready: false,
      busy: false,
      revision: 0,
      director: false
    }
  },
  computed: {
    size() {
      return {
        width: Math.max(1600, ...this.doc.nodes.map((n) => n.position.x + 700)) + 'px',
        height: Math.max(900, ...this.doc.nodes.map((n) => n.position.y + 620)) + 'px'
      }
    },
    links() {
      const points = new Map(this.doc.nodes.map((n) => [n.id, n.position]))
      return this.doc.edges
        .map((e) => ({ id: e.id, a: points.get(e.source), b: points.get(e.target) }))
        .filter((e) => e.a && e.b)
    }
  },
  mounted() {
    this.load()
    for (const [kind, type] of Object.entries({ image: 2, audio: 3, video: 4 })) {
      ModelApi.getModelSimpleList(type)
        .then(({ data }) => {
          this.models[kind] = (data || []).filter((m) =>
            kind === 'video' ? isDramaVideoModel(m) : kind !== 'image' || m.platform !== 'MIDJOURNEY'
          )
        })
        .catch(() => {})
    }
  },
  beforeDestroy() {
    this.pauseMedia()
    this.release()
  },
  deactivated() {
    this.pauseMedia()
  },
  methods: {
    resolutions(node) {
      return getDramaResolutions(this.models.video.find((m) => m.id === node.data.modelId))
    },
    pauseMedia() {
      this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
    },
    /** 按绑定的项目资源展示最新结果，轮询不改写画布的草稿内容 */
    resource(node) {
      const ref = node.data.business
      if (!ref) return {}
      if (ref.type === 'character') {
        const actor = this.detail.characters.find((item) => item.id === ref.id)
        if (node.kind === 'audio') return actor?.audios?.find((item) => item.id === actor.sampleAudioId) || {}
        return actor?.appearances?.find((item) => item.id === ref.appearanceId) || {}
      }
      const field = { prop: 'visualAssets', location: 'locations', storyboard: 'storyboards' }[ref.type]
      return this.detail[field]?.find((item) => item.id === ref.id) || {}
    },
    candidates(node) {
      if (node.kind !== 'image' || !['character', 'location'].includes(node.data.purpose)) return []
      return this.resource(node).imageUrls || []
    },
    mediaUrl(node) {
      const item = this.resource(node)
      return (
        item.imageUrls?.[item.selectedIndex] ||
        item.imageUrl ||
        item.videoUrl ||
        item.fileUrl ||
        node.data.url
      )
    },
    running(node) {
      const item = this.resource(node)
      return isDramaRunning(node.kind === 'video' ? item.videoStatus : item.status)
    },
    async run(node, action, index) {
      if (this.executing || this.busy || this.running(node)) return
      if (action === 'generate') {
        if (node.kind !== 'script' && !node.data.modelId) return this.$message.warning('请选择模型')
        if (node.kind === 'audio' && (!node.data.voice?.trim() || !node.data.content?.trim())) {
          return this.$message.warning('请填写音色标识和样音文本')
        }
        if (node.kind === 'video' && this.detail.project.status === 20) {
          return this.$message.warning('剧本已修改，请重新拆分分镜')
        }
      }
      if (
        action === 'plan' &&
        !(await this.$modal
          .confirm('拆分分镜会先分析角色场景，再替换当前剧本的分镜，确认继续？')
          .catch(() => false))
      ) {
        return
      }
      this.executing = true
      this.release()
      try {
        if (this.dirty() && !(await this.save(true))) return
        await executeNode(this, action, node.id, index)
        if (this.dirty() && !(await this.save(true))) return
        this.$message.success(action === 'generate' ? '生成请求已提交' : '操作成功')
      } catch (error) {
        if (error instanceof Error) this.$message.error(error.message)
      } finally {
        try {
          await this.refresh()
        } finally {
          this.executing = false
        }
      }
    },
    async load() {
      this.busy = true
      try {
        const { data } = await DramaCanvasApi.getCanvas(this.projectId)
        if (!data || data.revision == null) return
        const doc = data.document || (data.revision === 0 ? emptyDramaCanvas() : null)
        if (
          doc?.schema !== 1 ||
          !Array.isArray(doc.nodes) ||
          !Array.isArray(doc.edges) ||
          doc.nodes.some((n) => !n.data || !n.position)
        ) {
          return
        }
        this.doc = doc
        this.baseline = JSON.stringify(doc)
        this.revision = data.revision
        this.ready = true
      } finally {
        this.busy = false
      }
    },
    dirty() {
      return (
        this.busy ||
        this.$refs.director?.dirty() ||
        (this.ready && JSON.stringify(this.doc) !== this.baseline)
      )
    },
    style(n) {
      return {
        left: n.position.x + 'px',
        top: n.position.y + 'px',
        width: (n.data.width || 285) + 'px',
        height: n.kind === 'group' ? n.data.height + 'px' : 'auto'
      }
    },
    add(kind) {
      if (!this.ready) return
      const i = this.doc.nodes.length
      this.doc.nodes.push(
        newDramaCanvasNode(kind, { x: 35 + (i % 4) * 330, y: 60 + Math.floor(i / 4) * 465 })
      )
    },
    remove() {
      removeDramaCanvasNodes(this.doc, this.selected)
      this.selected = []
    },
    copy() {
      this.selected = cloneDramaCanvasNodes(this.doc, this.selected).map((n) => n.id)
    },
    group() {
      groupDramaCanvasNodes(this.doc, this.selected)
      this.selected = []
    },
    connect() {
      const [source, target] = this.selected
      const issue = getDramaConnectionIssue(this.doc, source, target)
      if (issue) return this.$message.warning(issue)
      this.doc.edges.push({ id: 'e-' + generateUUID(), source, target })
      this.selected = []
    },
    removeEdge(id) {
      this.doc.edges = this.doc.edges.filter((e) => e.id !== id)
    },
    drag(node, event) {
      this.release()
      const items = this.doc.nodes
        .filter((n) => n === node || n.parentId === node.id)
        .map((n) => ({ n, x: n.position.x, y: n.position.y }))
      this.move = (e) => {
        for (const { n, x, y } of items) {
          n.position.x = Math.max(0, x + e.clientX - event.clientX)
          n.position.y = Math.max(0, y + e.clientY - event.clientY)
        }
      }
      document.addEventListener('mousemove', this.move)
      document.addEventListener('mouseup', this.release)
    },
    release() {
      document.removeEventListener('mousemove', this.move)
      document.removeEventListener('mouseup', this.release)
    },
    async direct(node) {
      if (this.dirty() && !(await this.save())) return
      this.director = true
      await this.$nextTick()
      if (!this.$refs.director) return this.$message.info('导演资源加载中，请稍后再打开')
      this.busy = true
      try {
        await this.$refs.director.open(this.projectId, node.id, node.data.directorSourceId)
      } finally {
        this.busy = false
      }
    },
    async save(silent = false) {
      if (this.busy || !this.ready) return false
      this.busy = true
      try {
        const document = JSON.parse(JSON.stringify(this.doc))
        const { data } = await DramaCanvasApi.saveCanvas({
          projectId: this.projectId,
          revision: this.revision,
          document
        })
        if (data == null) throw new Error('未返回画布修订号')
        this.revision = data
        this.baseline = JSON.stringify(document)
        if (!silent) this.$message.success('画布已保存')
        return true
      } catch (error) {
        this.$message.error(error.message || '画布保存失败，请重试')
        return false
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
<style scoped>
.workspace {
  overflow: auto;
  height: 65vh;
  margin-top: 14px;
  background: #edf3f8;
}
.sheet {
  position: relative;
}
.block {
  position: absolute;
  background: white;
  border: 1px solid #c5d0da;
  padding: 10px;
  border-radius: 8px;
}
.group {
  background: rgba(56, 132, 220, 0.08);
}
header {
  cursor: move;
  font-weight: bold;
  margin-bottom: 8px;
}
video,
audio {
  width: 100%;
  max-height: 110px;
}
</style>
