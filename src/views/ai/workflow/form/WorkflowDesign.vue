<template>
  <section class="designer">
    <div class="toolbar">
      <el-select
        v-model="type"
        size="small"
        placeholder="选择节点类型"
        filterable
      >
        <el-option
          v-for="(label, key) in addableTypes"
          :key="key"
          :label="label"
          :value="key"
        />
      </el-select>
      <el-button
        size="small"
        @click="add"
      >添加节点</el-button>
      <el-button
        size="small"
        @click="check"
      >校验</el-button>
      <el-button
        v-hasPermi="['ai:workflow:test']"
        size="small"
        type="primary"
        :disabled="!workflowId"
        @click="showDebug(false)"
      >
        调试
      </el-button>
      <el-button
        v-hasPermi="['ai:workflow:test']"
        size="small"
        :disabled="!workflowId || !selected || ['start', 'loop', 'confirm'].includes(selected.type)"
        @click="showDebug(true)"
      >
        单节点试跑
      </el-button>
    </div>
    <div class="board">
      <div class="viewport">
        <div
          class="canvas"
          :style="size"
        >
          <svg
            width="100%"
            height="100%"
          >
            <defs>
              <marker
                id="flow-arrow"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path
                  d="M0 0 L8 4 L0 8Z"
                  fill="#409eff"
                />
              </marker>
            </defs>
            <path
              v-for="(edge, i) in graph.edges"
              :key="i"
              :d="line(edge)"
              stroke="#409eff"
              stroke-width="2"
              fill="none"
              marker-end="url(#flow-arrow)"
            />
          </svg>
          <div
            v-for="node in graph.nodes"
            :key="node.id"
            :style="nodeStyle(node)"
            class="node"
            :class="{ active: node === selected }"
            @mousedown.left.prevent="drag(node, $event)"
          >
            <strong>{{ node.data.name || node.data.label || types[node.type] || node.type }}</strong>
            <div>{{ node.id }}</div>
          </div>
        </div>
      </div>
      <aside v-if="selected">
        <b>{{ selected.id }} · 节点配置</b>
        <el-input
          v-model="selected.data.name"
          placeholder="节点名称"
          maxlength="64"
        />
        <el-input
          v-model="draft"
          type="textarea"
          :rows="12"
          @input="apply"
        />
        <p
          v-if="error"
          class="error"
        >{{ error }}</p>
        <el-button
          v-if="!['start', 'end'].includes(selected.type)"
          type="text"
          @click="remove"
        >
          删除节点
        </el-button>
        <h4>输出连线</h4>
        <div
          v-for="edge in outputs"
          :key="edge.id"
        >
          {{ edge.sourceHandle }} → {{ edge.target }}
          <el-button
            type="text"
            @click="graph.edges.splice(graph.edges.indexOf(edge), 1)"
          >移除</el-button>
        </div>
        <el-input
          v-model="handle"
          size="small"
          placeholder="分支出口标识（可选）"
        />
        <el-select
          v-model="target"
          placeholder="目标节点"
          size="small"
        >
          <el-option
            v-for="n in graph.nodes"
            :key="n.id"
            :disabled="n === selected"
            :value="n.id"
          />
        </el-select>
        <el-button
          size="small"
          :disabled="!target"
          @click="connect"
        >连接</el-button>
      </aside>
    </div>
    <el-dialog
      :title="nodeKey ? '试跑节点 ' + nodeKey : '调试工作流'"
      :visible.sync="visible"
      append-to-body
      :show-close="!running || !!runId"
      :close-on-click-modal="!running"
      :close-on-press-escape="!running"
      @close="closeDebug"
    >
      <el-input
        v-model="inputs"
        type="textarea"
        :rows="4"
        :placeholder="nodeKey ? '上游节点输出 JSON，以节点编号为键' : '输入参数 JSON'"
      />
      <node-confirm
        v-for="node in pendingNodes"
        :key="[runId, node.nodeKey, node.iterationIndex].join(':')"
        :run-id="runId"
        :node="node"
        @submitted="poll(runId)"
      />
      <pre>{{ result }}</pre>
      <el-button
        :loading="running"
        @click="debug"
      >开始调试</el-button>
      <el-button
        v-if="running && runId"
        @click="stop"
      >停止运行</el-button>
    </el-dialog>
  </section>
</template>
<script>
import NodeConfirm from '../run/NodeConfirm.vue'
import { validateWorkflow } from '@/api/ai/workflow'
import { WorkflowRunApi } from '@/api/ai/workflow/run'

function parseObject(text) {
  const value = JSON.parse(text)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('请输入 JSON 对象')
  return value
}
export default {
  name: 'AiWorkflowDesign',
  components: { NodeConfirm },
  inject: ['workflowData'],
  props: { workflowId: { type: [Number, String], default: undefined }},
  data() {
    return {
      type: 'template',
      types: {
        start: '开始',
        template: '内容模板',
        llm: '大模型',
        knowledge: '知识检索',
        condition: '条件分支',
        http: 'HTTP 请求',
        code: 'JS 代码',
        agent: 'Agent',
        search: '联网搜索',
        loop: '循环',
        confirm: '人工确认',
        image: '生图',
        ocr: '文字识别',
        asr: '语音识别',
        speech: '语音合成',
        video: '生成视频',
        music: '生成音乐',
        mindmap: '思维导图',
        mcp: 'MCP 调用',
        tool: '工具执行',
        intent: '意图识别',
        channel: '渠道消息',
        end: '结束'
      },
      selected: null,
      draft: '',
      error: '',
      target: '',
      handle: '',
      visible: false,
      inputs: '{}',
      nodeKey: '',
      result: '',
      running: false,
      pendingNodes: [],
      runId: null
    }
  },
  computed: {
    addableTypes() {
      return Object.fromEntries(
        Object.entries(this.types).filter(([type]) => !['start', 'end'].includes(type))
      )
    },
    graph() {
      return this.workflowData.value
    },
    outputs() {
      return this.graph.edges.filter((e) => e.source === this.selected.id)
    },
    offset() {
      const nodes = this.graph.nodes
      return {
        x: -Math.min(0, ...nodes.map((n) => this.position(n).x - 20)),
        y: -Math.min(0, ...nodes.map((n) => this.position(n).y - 20))
      }
    },
    size() {
      const nodes = this.graph.nodes
      return {
        width: Math.max(980, ...nodes.map((n) => this.position(n).x + this.offset.x + 220)) + 'px',
        height: Math.max(540, ...nodes.map((n) => this.position(n).y + this.offset.y + 120)) + 'px'
      }
    }
  },
  watch: {
    graph(graph) {
      this.error = ''
      this.select(graph.nodes[0])
    }
  },
  created() {
    this.select(this.graph.nodes[0])
  },
  beforeDestroy() {
    this.release()
    this.closeDebug()
  },
  methods: {
    closeDebug() {
      if (this.runId && this.running) this.stop().catch(() => {})
      this.clear()
    },
    position(node) {
      const parent = node.parentNode && this.graph.nodes.find((n) => n.id === node.parentNode)
      if (!parent) return node.position
      return { x: node.position.x + parent.position.x, y: node.position.y + parent.position.y }
    },
    line(edge) {
      const a = this.graph.nodes.find((n) => n.id === edge.source)
      const b = this.graph.nodes.find((n) => n.id === edge.target)
      if (!a || !b) return ''
      const x = this.position(a).x + this.offset.x + 160
      const y = this.position(a).y + this.offset.y + 32
      const u = this.position(b).x + this.offset.x
      const v = this.position(b).y + this.offset.y + 32
      return 'M' + x + ' ' + y + ' C' + (x + 70) + ' ' + y + ' ' + (u - 70) + ' ' + v + ' ' + u + ' ' + v
    },
    select(node) {
      if (node && node.data.name == null) this.$set(node.data, 'name', node.data.label || '')
      this.selected = node
      this.draft = JSON.stringify((node && node.data.config) || {}, null, 2)
      this.target = ''
      this.handle = ''
    },
    loopSize(node) {
      const children = this.graph.nodes.filter((child) => child.parentNode === node.id)
      return {
        width: Math.max(440, ...children.map((child) => child.position.x + 180)),
        height: Math.max(260, ...children.map((child) => child.position.y + 84))
      }
    },
    nodeStyle(node) {
      const position = this.position(node)
      const style = {
        left: position.x + this.offset.x + 'px',
        top: position.y + this.offset.y + 'px',
        zIndex: 1
      }
      if (node.type === 'loop') {
        const size = this.loopSize(node)
        Object.assign(style, {
          width: size.width + 'px',
          height: size.height + 'px',
          background: 'rgba(64,158,255,.07)',
          zIndex: 0
        })
      }
      return style
    },
    drag(node, event) {
      if (this.error && node !== this.selected) return
      if (this.selected !== node) this.select(node)
      const x = node.position.x - event.clientX
      const y = node.position.y - event.clientY
      const offset = this.offset
      const parent = node.parentNode && this.graph.nodes.find((item) => item.id === node.parentNode)
      const bounds = parent && this.loopSize(parent)
      this.move = (e) => {
        if (bounds) {
          node.position.x = Math.max(10, Math.min(bounds.width - 170, x + e.clientX))
          node.position.y = Math.max(64, Math.min(bounds.height - 74, y + e.clientY))
          return
        }
        node.position.x = Math.max(20 - offset.x, x + e.clientX)
        node.position.y = Math.max(20 - offset.y, y + e.clientY)
      }
      this.onDrop = () => {
        if (
          parent ||
          ['start', 'end', 'loop'].includes(node.type) ||
          this.graph.edges.some((edge) => edge.source === node.id || edge.target === node.id)
        ) {
          return
        }
        const loop = this.graph.nodes.find((candidate) => {
          if (candidate.type !== 'loop') return false
          const { width, height } = this.loopSize(candidate)
          const left = node.position.x - candidate.position.x
          const top = node.position.y - candidate.position.y
          return left >= 0 && left < width && top >= 0 && top < height
        })
        if (!loop) return
        const { width, height } = this.loopSize(loop)
        this.$set(node, 'parentNode', loop.id)
        node.position.x = Math.max(10, Math.min(width - 170, node.position.x - loop.position.x))
        node.position.y = Math.max(64, Math.min(height - 74, node.position.y - loop.position.y))
      }
      document.addEventListener('mousemove', this.move)
      document.addEventListener('mouseup', this.release)
    },
    release(event) {
      if (event && this.onDrop) this.onDrop()
      this.onDrop = null
      document.removeEventListener('mousemove', this.move)
      document.removeEventListener('mouseup', this.release)
    },
    apply() {
      try {
        this.$set(this.selected.data, 'config', parseObject(this.draft))
        this.error = ''
      } catch (e) {
        this.error = '节点配置需要合法的 JSON 对象'
      }
    },
    nextId(list, type) {
      let i = 1
      while (list.some((item) => item.id === type + '_' + i)) i++
      return type + '_' + i
    },
    add() {
      if (this.error) return
      const parentNode = this.selected?.type === 'loop' ? this.selected.id : this.selected?.parentNode
      if (parentNode && this.type === 'loop') return this.$message.warning('循环不能嵌套')
      const siblings = this.graph.nodes.filter((n) => n.parentNode === parentNode)
      const node = {
        parentNode,
        id: this.nextId(this.graph.nodes, this.type),
        type: this.type,
        position: { x: 80, y: Math.max(0, ...siblings.map((n) => n.position.y)) + 100 },
        data: { name: '', config: {}}
      }
      this.graph.nodes.push(node)
      this.select(node)
    },
    remove() {
      const ids = new Set(
        this.graph.nodes
          .filter((n) => n === this.selected || n.parentNode === this.selected.id)
          .map((n) => n.id)
      )
      this.graph.edges = this.graph.edges.filter((e) => !ids.has(e.source) && !ids.has(e.target))
      this.graph.nodes = this.graph.nodes.filter((n) => !ids.has(n.id))
      this.error = ''
      this.select(this.graph.nodes[0])
    },
    connect() {
      const target = this.graph.nodes.find((n) => n.id === this.target)
      if (!target || target === this.selected || target.type === 'start' || this.selected.type === 'end') {
        return this.$message.warning('请选择有效的连接节点')
      }
      if ((target.parentNode || '') !== (this.selected.parentNode || '')) {
        return this.$message.warning('不能跨循环连线')
      }
      const edges = this.graph.edges
      if (
        edges.some(
          (e) =>
            e.source === this.selected.id &&
            e.target === this.target &&
            (e.sourceHandle || '') === this.handle
        )
      ) {
        return
      }
      edges.push({
        id: this.nextId(edges, 'edge'),
        source: this.selected.id,
        target: this.target,
        sourceHandle: this.handle || undefined
      })
      this.target = ''
      this.handle = ''
    },
    async validate() {
      if (this.error || !this.graph.nodes.length) throw new Error(this.error || '请添加节点')
      const graph = JSON.stringify(this.graph)
      const { data } = await validateWorkflow({ graph })
      if (!data.valid) {
        throw new Error((data.errors || []).map((e) => e.message).join('；') || '工作流校验失败')
      }
      if (graph !== JSON.stringify(this.graph)) throw new Error('流程已修改，请重新校验')
      return graph
    },
    async check() {
      try {
        await this.validate()
        this.$message.success('校验通过')
      } catch (e) {
        this.$message.warning(e.message)
      }
    },
    showDebug(single) {
      this.nodeKey = single ? this.selected.id : ''
      this.result = ''
      this.inputs = '{}'
      this.visible = true
    },
    async debug() {
      if (this.running) return
      this.running = true
      this.result = ''
      try {
        const inputs = parseObject(this.inputs)
        if (this.nodeKey) {
          if (this.error) throw new Error(this.error)
          const { data } = await WorkflowRunApi.debugWorkflowNode({
            workflowId: this.workflowId,
            graph: JSON.stringify(this.graph),
            nodeKey: this.nodeKey,
            state: inputs
          })
          this.result = JSON.stringify(data, null, 2)
          this.running = false
          return
        }
        const graph = await this.validate()
        if (!this.visible) return
        const { data } = await WorkflowRunApi.debugWorkflowRun({ workflowId: this.workflowId, graph, inputs })
        if (!this.visible || this._isDestroyed) return WorkflowRunApi.stopWorkflowRun(data)
        this.runId = data
        this.poll(data)
      } catch (e) {
        this.running = false
        this.$message.warning(e.message)
      }
    },
    async poll(id) {
      clearTimeout(this.timer)
      try {
        const { data } = await WorkflowRunApi.getWorkflowRun(id)
        if (this.runId !== id) return
        this.result = JSON.stringify(data, null, 2)
        this.pendingNodes = data.status === 50 ? (data.nodes || []).filter((node) => node.status === 50) : []
        if ([10, 50].includes(data.status)) this.timer = setTimeout(() => this.poll(id), 1000)
        else this.clear()
      } catch (e) {
        if (this.runId === id) this.clear()
      }
    },
    stop() {
      return WorkflowRunApi.stopWorkflowRun(this.runId)
    },
    clear() {
      this.pendingNodes = []
      clearTimeout(this.timer)
      this.runId = null
      this.running = false
    }
  }
}
</script>
<style scoped>
.designer {
  width: 100%;
  padding: 12px;
}
.toolbar {
  margin-bottom: 12px;
}
.board {
  display: flex;
  border: 1px solid #dcdfe6;
}
.viewport {
  overflow: auto;
  height: 65vh;
  flex: 1;
}
.canvas {
  position: relative;
  background: radial-gradient(#dcdfe6 1px, transparent 1px) 0 0/18px 18px;
}
.node {
  position: absolute;
  background: white;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  padding: 10px;
  width: 160px;
  height: 64px;
  cursor: move;
  overflow: hidden;
}
.active {
  border-color: #409eff;
  box-shadow: 0 2px 8px #409eff33;
}
aside {
  width: 300px;
  padding: 16px;
  overflow: auto;
  border-left: 1px solid #ddd;
  max-height: 65vh;
}
.error {
  color: #f56c6c;
}
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
