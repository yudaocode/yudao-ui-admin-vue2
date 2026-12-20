<template>
  <div class="session-page">
    <el-dialog
      title="新建会话"
      :visible.sync="visible"
      append-to-body
      width="440px"
    >
      <el-select
        v-model="agentId"
        filterable
        placeholder="请选择 Agent"
      >
        <el-option
          v-for="agent in agents"
          :key="agent.id"
          :value="agent.id"
          :label="agent.name"
        />
      </el-select>
      <div slot="footer">
        <el-button @click="visible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="loading"
          :disabled="!agentId"
          @click="createSession"
        >
          开始对话
        </el-button>
      </div>
    </el-dialog>
    <el-aside
      width="280px"
      class="session-sidebar"
    >
      <div class="sidebar-header">
        <span>我的会话</span>
        <el-button
          type="primary"
          size="mini"
          icon="el-icon-plus"
          @click="visible = true"
        >新建</el-button>
      </div>
      <el-input
        v-model="keyword"
        size="small"
        clearable
        placeholder="搜索会话"
        class="session-search"
      />
      <div
        v-loading="loading"
        class="session-list"
      >
        <div
          v-for="item in filteredSessions"
          :key="item.id"
          class="session-item"
          :class="{ active: item.id === activeId }"
          @click="selectSession(item)"
        >
          <div class="session-title">{{ item.title || '未命名会话' }}</div>
          <div class="session-meta">{{ parseTime(item.updateTime || item.createTime) || '' }}</div>
        </div>
        <el-empty
          v-if="!filteredSessions.length"
          description="暂无会话"
        />
      </div>
    </el-aside>
    <section class="session-main">
      <Workspace
        v-if="activeId"
        :key="activeId"
        ref="workspace"
        :session-id="activeId"
      />
      <div class="session-header">
        <el-button
          v-if="activeId"
          type="text"
          @click="$refs.workspace.open()"
        >工作空间</el-button>
        <model-select
          v-if="activeSession"
          :value="activeSession.modelId"
          :type="1"
          clearable
          placeholder="默认模型"
          :disabled="streaming || savingSettings"
          @loaded="models = $event"
          @change="changeModel"
        />
        <el-button
          v-if="activeSession && !streaming"
          type="text"
          @click="rename"
        >重命名</el-button>
        <span>{{ activeSession ? activeSession.title : '新会话' }}</span>
        <el-button
          v-if="activeId && !streaming"
          type="text"
          @click="deleteActive"
        >删除</el-button>
      </div>
      <div
        ref="messageBox"
        class="message-list"
      >
        <el-empty
          v-if="!activeId"
          description="请选择或新建会话"
        />
        <div
          v-for="message in messages"
          :key="message.id"
          class="message-row"
          :class="message.role"
        >
          <div class="message-role">{{ message.role === 'user' ? '我' : 'AI' }}</div>
          <div class="message-content">
            <session-message-parts :message="message" />
            <details v-if="message.chunks?.length || message.webSearchPages?.length">
              <summary>引用资料</summary>
              <p
                v-for="(ref, i) in [...(message.chunks || []), ...(message.webSearchPages || [])]"
                :key="i"
              >
                {{ ref.title || ref.name || ref.content || ref }}
              </p>
            </details>
            <small v-if="message.totalTokens != null">Token 用量 {{ message.totalTokens }}</small>
            <small v-if="message.compaction">上下文压缩 {{ message.compaction.status }}</small>
            <template
              v-if="
                !streaming &&
                  (interrupted ? message.id === messageId : message === messages[messages.length - 1])
              "
            >
              <template v-for="part in message.parts">
                <el-button
                  v-if="part.toolCall && part.toolCall.status === 10 && part.toolCall.confirmStatus === 10"
                  :key="part.id"
                  size="small"
                  @click="reviewTool(message, part)"
                >
                  确认工具调用
                </el-button>
                <el-button
                  v-else-if="
                    part.toolCall &&
                      part.toolCall.ask &&
                      !part.toolCall.ask.confirm &&
                      part.toolCall.ask.questions &&
                      !(part.toolCall.ask.answers || []).length &&
                      !part.toolCall.ask.answerTime
                  "
                  :key="part.id"
                  size="small"
                  @click="ask(message, part)"
                >
                  回答问题
                </el-button>
              </template>
              <el-button
                v-if="interrupted"
                size="small"
                @click="stream(undefined, message, true)"
              >
                继续接收
              </el-button>
            </template>
          </div>
        </div>
      </div>
      <el-dialog
        title="回答问题"
        :visible.sync="asking"
        append-to-body
      >
        <div
          v-for="(question, i) in questions"
          :key="i"
        >
          <h4>{{ question.question }}</h4>
          <el-checkbox-group
            v-if="question.multiSelect"
            v-model="answers[i].options"
          >
            <el-checkbox
              v-for="option in question.options"
              :key="option.label"
              :label="option.label"
            >
              {{ option.label }} {{ option.description }}
            </el-checkbox>
          </el-checkbox-group>
          <el-radio-group
            v-else
            v-model="answers[i].options[0]"
          >
            <el-radio
              v-for="option in question.options"
              :key="option.label"
              :label="option.label"
            >
              {{ option.label }} {{ option.description }}
            </el-radio>
          </el-radio-group>
          <el-input
            v-model="answers[i].text"
            placeholder="补充回答"
          />
          <el-checkbox v-model="answers[i].skipped">跳过本题</el-checkbox>
        </div>
        <el-button
          slot="footer"
          type="primary"
          :loading="streaming"
          @click="answer"
        >提交回答</el-button>
      </el-dialog>
      <div class="composer">
        <el-input
          v-model="prompt"
          type="textarea"
          :rows="3"
          :disabled="streaming || !activeId"
          placeholder="输入消息，按 Ctrl+Enter 发送"
          @keydown.ctrl.enter.native="sendMessage"
        />
        <el-checkbox
          v-if="canSearch"
          :value="webSearch"
          :disabled="streaming || savingSettings"
          @change="saveSettings({ webSearch: $event })"
        >
          联网搜索
        </el-checkbox>
        <el-select
          v-if="reasoningLevels.length"
          :value="effectiveLevel"
          :disabled="streaming || savingSettings"
          @change="saveSettings({ reasoningLevel: $event })"
        >
          <el-option
            v-for="level in reasoningLevels"
            :key="level"
            :value="level"
            :label="level"
          />
        </el-select>
        <upload-file
          v-if="activeId && !streaming"
          v-model="attachmentUrls"
          :limit="5"
          :file-type="['txt', 'pdf', 'docx', 'md', 'jpg', 'png']"
        />
        <div class="composer-actions">
          <el-button
            v-if="streaming"
            type="danger"
            @click="stopMessage"
          >停止</el-button>
          <el-button
            v-else
            type="primary"
            :disabled="savingSettings || !activeId || interrupted || !prompt.trim()"
            @click="sendMessage"
          >
            发送
          </el-button>
        </div>
      </div>
    </section>
  </div>
</template>
<script>
import { AgentApi } from '@/api/ai/agent'
import { SessionApi } from '@/api/ai/session'
import { SessionMessageApi } from '@/api/ai/session/message'
import UploadFile from '@/components/UploadFile'
import ModelSelect from '../model/components/ModelSelect.vue'
import Workspace from './components/Workspace.vue'
import SessionMessageParts from './components/SessionMessageParts.vue'
export default {
  name: 'AiSession',
  components: { UploadFile, ModelSelect, Workspace, SessionMessageParts },
  beforeRouteUpdate(to, from, next) {
    if (this.streaming) return next(false)
    this.controller?.abort()
    this.activeId = undefined
    this.activeSession = null
    this.messages = []
    this.visible = false
    next()
    this.$nextTick(() => this.init())
  },
  data() {
    return {
      loading: false,
      visible: false,
      agentId: undefined,
      agents: [],
      messageId: undefined,
      stopRequested: false,
      sessions: [],
      activeId: undefined,
      activeSession: null,
      messages: [],
      keyword: '',
      prompt: '',
      attachmentUrls: [],
      webSearch: false,
      models: [],
      reasoningLevel: undefined,
      streaming: false,
      savingSettings: false,
      controller: null,
      asking: false,
      questions: [],
      answers: [],
      interrupted: false
    }
  },
  computed: {
    filteredSessions() {
      const value = this.keyword.trim().toLowerCase()
      return value
        ? this.sessions.filter((item) => (item.title || '').toLowerCase().includes(value))
        : this.sessions
    },
    canSearch() {
      return !!this.agents.find((a) => String(a.id) === String(this.activeSession?.agentId))?.webSearchEnabled
    },
    reasoningConfig() {
      const session = this.activeSession
      const agent = this.agents.find((a) => String(a.id) === String(session?.agentId))
      return this.models.find((m) => String(m.id) === String(session?.modelId || agent?.modelId))
        ?.reasoningConfig
    },
    reasoningLevels() {
      return (this.reasoningConfig?.levels || []).map((item) => item.level)
    },
    effectiveLevel() {
      if (!this.reasoningLevels.length) return undefined
      return this.reasoningLevels.includes(this.reasoningLevel)
        ? this.reasoningLevel
        : this.reasoningConfig.defaultLevel || this.reasoningLevels[0]
    }
  },
  created() {
    this.init()
  },
  deactivated() {
    if (!this.streaming) this.controller?.abort()
    this.sessionRoute = null
  },
  activated() {
    if (this.streaming) {
      this.refreshOnFinish = true
      return
    }
    if (this.sessionRoute !== this.$route.fullPath && !this.streaming) {
      this.activeSession = null
      this.activeId = undefined
      this.messages = []
      this.visible = false
      this.init()
    }
  },
  beforeDestroy() {
    if (this.controller) this.controller.abort()
  },
  methods: {
    loadSessions() {
      this.loading = true
      return SessionApi.getSessionMyList()
        .then((response) => {
          const data = response.data || {}
          this.sessions = data.list || data.records || (Array.isArray(data) ? data : [])
        })
        .finally(() => {
          this.loading = false
        })
    },
    async init() {
      this.sessionRoute = this.$route.fullPath
      await this.loadSessions()
      const { id, agentId } = this.$route.query
      const session = this.sessions.find((row) => String(row.id) === String(id))
      if (session) await this.selectSession(session)
      this.agents = (await AgentApi.getAgentSimpleList()).data || []
      if (this.$route.query.open === '1') this.visible = true
      const agent = this.agents.find((row) => String(row.id) === String(agentId))
      if (agent) {
        this.agentId = agent.id
        this.visible = true
      }
    },
    async createSession() {
      if (!this.agentId || this.loading || this.streaming) return
      this.loading = true
      try {
        const { data: id } = await SessionApi.createSessionMy({ agentId: this.agentId })
        const { data: item } = await SessionApi.getSessionMy(id)
        if (!item) return this.$message.error('无法读取会话')
        this.visible = false
        this.sessions.unshift(item)
        await this.selectSession(item)
      } finally {
        this.loading = false
      }
    },
    async saveSettings(settings) {
      const item = this.activeSession
      if (!item) return
      if (this.savingSettings) return
      this.savingSettings = true
      try {
        await SessionApi.updateSessionMy({ id: item.id, ...settings })
        for (const key of Object.keys(settings)) {
          this.$set(item, key, settings[key])
          if (item === this.activeSession) this[key] = settings[key]
        }
      } catch {
        return
      } finally {
        this.savingSettings = false
      }
    },
    async changeModel(modelId) {
      const item = this.activeSession
      if (!item || this.savingSettings) return
      this.savingSettings = true
      try {
        await SessionApi.updateSessionModelMy({ id: item.id, modelId: modelId || undefined })
        this.$set(item, 'modelId', modelId || undefined)
        this.$set(item, 'reasoningLevel', undefined)
        if (this.activeSession === item) this.reasoningLevel = undefined
      } catch {
        return
      } finally {
        this.savingSettings = false
      }
    },
    async rename() {
      const item = this.activeSession
      const result = await this.$prompt('请输入会话名称', '重命名', {
        inputValue: item.title,
        inputPattern: /\S/,
        inputErrorMessage: '请输入会话名称'
      }).catch(() => null)
      if (!result) return
      const title = result.value.trim()
      await SessionApi.updateSessionMy({ id: item.id, title })
      this.$set(item, 'title', title)
    },
    async selectSession(item) {
      if (this.streaming || this.activeId === item.id) return
      this.interrupted = false
      this.lastEventId = undefined
      this.continuation = null
      this.controller?.abort()
      this.controller = null
      this.activeSession = item
      this.activeId = item.id
      this.messages = []
      this.prompt = ''
      this.attachmentUrls = []
      this.reasoningLevel = item.reasoningLevel
      this.webSearch = !!item.webSearch
      const { data } = await SessionMessageApi.getSessionMessageMyList(item.id)
      if (this.activeSession !== item || this.streaming || this._isDestroyed) return
      this.messages = data || []
      const last = [...this.messages].reverse().find((m) => m.role === 'assistant' && m.status === 0)
      if (last?.role === 'assistant' && last.status === 0) {
        this.$set(last, 'parts', [])
        this.stream(undefined, last, true)
      } else if (this.hasBackgroundAgent()) {
        const anchor = [...this.messages].reverse().find(message => message.role === 'assistant')
        if (anchor) this.stream(undefined, anchor, false, true)
      }
    },
    hasBackgroundAgent() {
      return this.messages.some(message => message.parts?.some(part => part.toolCall?.subAgent?.background))
    },
    updateSubAgent(data) {
      if (!data?.sessionId) return
      this.messages.forEach(message => {
        message.parts?.forEach(part => {
          const agent = part.toolCall?.subAgent
          if (agent && String(agent.sessionId) === String(data.sessionId)) {
            this.$set(agent, 'status', data.status)
            this.$set(agent, 'totalTokens', data.totalTokens)
          }
        })
      })
    },
    async reviewTool(message, part) {
      const choice = await this.$confirm(
        '是否允许调用 ' + (part.toolCall.title || part.toolCall.name || '该工具') + '？',
        '确认工具调用',
        { distinguishCancelAndClose: true, cancelButtonText: '拒绝', confirmButtonText: '允许' }
      ).catch((action) => action)
      if (choice === 'close' || this.streaming || !this.messages.includes(message)) return
      const approved = choice === 'confirm'
      return this.continueTool((silent) =>
        SessionMessageApi.confirmSessionMessageTool(
          { messageId: message.id, partId: part.id, approved },
          silent
        )
      )
    },
    ask(message, part) {
      this.questions = part.toolCall.ask.questions
      this.answers = this.questions.map(() => ({ options: [], text: '', skipped: false }))
      this.pending = { messageId: message.id, toolCallId: part.toolCall.ask.toolCallId }
      this.asking = true
    },
    answer() {
      if (this.answers.some((a) => !a.skipped && !a.options.length && !a.text.trim())) {
        return this.$message.warning('请回答或选择跳过')
      }
      const answers = this.answers.map((a) => (a.skipped ? { skipped: true } : a))
      const data = { ...this.pending, answers }
      return this.continueTool((silent) => SessionMessageApi.answerSessionMessage(data, silent))
    },
    async continueTool(submit) {
      if (this.streaming) return
      this.controller?.abort()
      this.controller = null
      this.streaming = true
      let id
      try {
        const response = await submit()
        id = response.data
        this.asking = false
      } finally {
        this.streaming = false
      }
      if (this._isDestroyed) return
      if (!id) {
        const session = this.activeSession
        this.activeId = undefined
        return this.selectSession(session)
      }
      this.lastEventId = undefined
      this.continuation = { id, submit }
      const next = { id, role: 'assistant', parts: [] }
      this.messages.push(next)
      return this.stream(undefined, next)
    },
    async sendMessage() {
      if (
        this.savingSettings ||
        this.interrupted ||
        !this.prompt.trim() ||
        !this.activeId ||
        this.streaming
      ) {
        return
      }
      const content = this.prompt.trim()
      this.prompt = ''
      const attachmentUrls = this.attachmentUrls
      this.attachmentUrls = []
      this.messages.push({
        id: 'user-' + Date.now(),
        role: 'user',
        content,
        attachments: attachmentUrls.map((url) => ({ url, name: url.split('/').pop() }))
      })
      const assistant = { id: 'assistant-' + Date.now(), role: 'assistant', parts: [] }
      this.messages.push(assistant)
      this.lastEventId = undefined
      return this.stream(
        {
          sessionId: this.activeId,
          content,
          webSearch: this.canSearch && this.webSearch,
          reasoningLevel: this.effectiveLevel,
          attachmentUrls
        },
        assistant
      )
    },
    async resubmitTool(id) {
      if (this.continuation && String(this.continuation.id) === String(id)) return this.continuation.submit(true)
      for (const message of this.messages) {
        const part = message.parts?.find((p) => String(p.toolCall?.ask?.continuationMessageId) === String(id))
        if (!part) continue
        const ask = part.toolCall.ask
        if (ask.confirm && ask.approved != null) {
          return SessionMessageApi.confirmSessionMessageTool(
            { messageId: message.id, partId: part.id, approved: ask.approved },
            true
          )
        }
        if (ask.answers?.length) {
          return SessionMessageApi.answerSessionMessage(
            { messageId: message.id, toolCallId: ask.toolCallId, answers: ask.answers },
            true
          )
        }
      }
    },
    async stream(payload, assistant, resume = false, follow = false) {
      if (this.streaming) return
      this.interrupted = false
      this.streaming = !follow
      this.controller?.abort()
      const controller = new AbortController()
      this.controller = controller
      this.messageId = payload ? undefined : assistant.id
      this.stopRequested = false
      let finished = follow
      let idle = false
      try {
        if (resume) {
          await this.resubmitTool(assistant.id).catch(() => {})
          if (controller !== this.controller || controller.signal.aborted) return
        }
        const onEvent = (event, data, id) => {
          if (controller !== this.controller || controller.signal.aborted) return
          if (event === 'subagent_done') {
            this.updateSubAgent(data)
            return
          }
          // 已完成的消息只跟随后续回复，忽略续传时重放的正文
          if (finished && event !== 'idle' && !(event === 'error' && !id)) {
            if (event !== 'stream' || this.messages.some(item => String(item.id) === String(data))) return
          }
          if (event === 'stream' && String(this.messageId) !== String(data)) this.lastEventId = undefined
          if (id) {
            if (!/^\d+-\d+$/.test(id)) return
            if (this.lastEventId) {
              const [time, seq] = id.split('-').map(Number)
              const [lastTime, lastSeq] = this.lastEventId.split('-').map(Number)
              if (id === this.lastEventId || time < lastTime || (time === lastTime && seq <= lastSeq)) {
                return
              }
            }
            this.lastEventId = id
          }
          if (event === 'stream') {
            if (this.messageId && String(data) !== String(this.messageId)) {
              assistant = { id: data, role: 'assistant', parts: [] }
              this.messages.push(assistant)
            }
            finished = false
            this.streaming = true
            idle = false
            this.messageId = data
            assistant.id = data
            if (this.stopRequested) this.stopMessage()
          } else if (event === 'delta' && data.partId) {
            const part = assistant.parts.find((p) => p.id === data.partId)
            if (part) this.$set(part, 'text', (part.text || '') + (data.text || ''))
            else assistant.parts.push({ id: data.partId, type: data.partType, text: data.text || '' })
          } else if (event === 'part' && data.id) {
            const index = assistant.parts.findIndex((p) => p.id === data.id)
            if (index < 0) assistant.parts.push(data)
            else this.$set(assistant.parts, index, data)
          } else if (event === 'refs') {
            this.$set(assistant, 'chunks', data.chunks || [])
            this.$set(assistant, 'webSearchPages', data.webSearchPages || [])
          } else if (event === 'usage') {
            this.$set(assistant, 'totalTokens', data.totalTokens)
          } else if (event === 'compaction') {
            this.$set(assistant, event, data)
          } else if (event === 'error') {
            finished = true
            const error = new Error(data?.msg || data || '生成失败')
            error.rejected = true
            throw error
          } else if (event === 'done') {
            finished = true
            this.$set(assistant, 'status', data?.status ?? 1)
            this.streaming = false
            if (this._inactive) controller.abort()
          } else if (event === 'idle') {
            idle = true
          }
          this.$nextTick(() => {
            const box = this.$refs.messageBox
            if (box) box.scrollTop = box.scrollHeight
          })
        }
        // 消息被受理后才可续传。重连只读取已有消息，绝不重新提交用户输入或工具操作。
        let attempts = 0
        let first = true
        while (controller === this.controller && !controller.signal.aborted) {
          const fromEventId = this.lastEventId
          try {
            await SessionMessageApi.sendStream(
              first ? payload : undefined,
              controller,
              onEvent,
              first && payload ? undefined : this.messageId,
              fromEventId
            )
          } catch (error) {
            if (error.rejected || !this.messageId || controller.signal.aborted) throw error
            if (finished && !this.hasBackgroundAgent()) throw error
          }
          if (finished && this.messageId && !idle && !this.stopRequested && !controller.signal.aborted &&
            controller === this.controller && !this._inactive && this.hasBackgroundAgent()) {
            // 后台子会话仍可能触发自动续轮；仅重新连接已有消息
            await new Promise(resolve => setTimeout(resolve, 3000))
            first = false
            continue
          }
          if (finished || idle || !this.messageId || this.stopRequested || controller.signal.aborted || controller !== this.controller) break
          // 仅收到新事件时重置次数；重放、心跳和空连接不算进展
          if (this.lastEventId && this.lastEventId !== fromEventId) attempts = 0
          if (attempts >= 3) break
          first = false
          attempts++
          await new Promise(resolve => setTimeout(resolve, 500 * attempts))
        }
        if (controller !== this.controller) return
        if (idle && !this._isDestroyed && !controller.signal.aborted) {
          const id = this.activeId
          const { data } = await SessionMessageApi.getSessionMessageMyList(id).catch(error => {
            if (!finished) throw error
            return {}
          })
          if (controller !== this.controller || controller.signal.aborted) return
          const saved = data?.find((item) => String(item.id) === String(this.messageId))
          if (this.activeId === id && saved?.status != null && saved.status !== 0) {
            const completed = this.messages.flatMap(message => (message.parts || []).map(part => part.toolCall?.subAgent))
              .filter(agent => agent?.status > 0)
            this.messages = data
            completed.forEach(agent => this.updateSubAgent(agent))
            finished = true
          }
        }
        if (!finished && !this.stopRequested && !controller.signal.aborted) { this.$message.warning('会话连接中断，请重新打开会话查看结果') }
      } catch (error) {
        if (!controller.signal.aborted) this.$message.error(error.message || '发送失败')
      } finally {
        if (controller === this.controller) {
          if (payload && !this.messageId && this.messages[this.messages.length - 1] === assistant) {
            this.messages.splice(-2)
            this.prompt = payload.content
            this.attachmentUrls = payload.attachmentUrls
          }
          this.interrupted = !finished && !!this.messageId && !this.stopRequested
          this.streaming = false
          this.controller = null
          if (this.refreshOnFinish && !this._inactive && !this._isDestroyed) {
            this.refreshOnFinish = false
            this.activeSession = null
            this.messages = []
            this.visible = false
            this.activeId = undefined
            this.init()
          }
        }
      }
    },
    async stopMessage() {
      this.stopRequested = true
      if (!this.messageId) return
      const controller = this.controller
      try {
        const { data } = await SessionMessageApi.stopSessionMessageMy(this.messageId)
        if (controller !== this.controller) return
        if (data) controller.abort()
        else {
          this.stopRequested = false
          this.$message.warning('当前暂时无法停止生成')
        }
      } catch {
        if (controller === this.controller) this.stopRequested = false
      }
    },
    deleteActive() {
      const id = this.activeId
      this.$modal
        .confirm('确认删除当前会话吗？')
        .then(() => SessionApi.deleteSessionMy(id))
        .then(() => {
          if (id !== this.activeId) return this.loadSessions()
          this.controller?.abort()
          this.activeId = undefined
          this.activeSession = null
          this.messages = []
          this.loadSessions()
        })
        .catch(() => {})
    }
  }
}
</script>
<style scoped>
.session-page {
  display: flex;
  height: calc(100vh - 84px);
  background: #fff;
}
.session-sidebar {
  border-right: 1px solid #ebeef5;
  padding: 16px;
}
.sidebar-header,
.session-header,
.composer-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.session-search {
  margin: 12px 0;
}
.session-list {
  height: calc(100% - 90px);
  overflow-y: auto;
}
.session-item {
  padding: 12px;
  cursor: pointer;
  border-radius: 4px;
}
.session-item.active,
.session-item:hover {
  background: #ecf5ff;
}
.session-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.session-meta {
  color: #909399;
  font-size: 12px;
  margin-top: 4px;
}
.session-main {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}
.session-header {
  height: 52px;
  padding: 0 20px;
  border-bottom: 1px solid #ebeef5;
  font-weight: 600;
}
.message-list {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}
.message-row {
  display: flex;
  margin-bottom: 16px;
}
.message-row.user {
  flex-direction: row-reverse;
}
.message-role {
  width: 36px;
  color: #909399;
  font-size: 12px;
}
.message-content {
  max-width: 75%;
  padding: 10px 14px;
  white-space: pre-wrap;
  word-break: break-word;
  background: #f4f4f5;
  border-radius: 6px;
}
.message-row.user .message-content {
  background: #ecf5ff;
}
.composer {
  padding: 12px 20px 20px;
  border-top: 1px solid #ebeef5;
}
</style>
