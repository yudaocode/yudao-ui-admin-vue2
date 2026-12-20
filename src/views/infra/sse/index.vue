<template>
  <div class="app-container">
    <doc-alert
      title="SSE 实时推送"
      url="https://doc.iocoder.cn/sse/"
    />
    <el-card shadow="never">
      <div slot="header">
        <el-tag :type="connected ? 'success' : 'info'">{{ statusNames[status] }} · {{ status }}</el-tag>
        HTTP · 服务端单向推送
        <el-button
          size="small"
          type="primary"
          :disabled="status !== 'CLOSED' || !ready"
          @click="connect"
        >
          开启连接
        </el-button>
        <el-button
          size="small"
          type="danger"
          plain
          :disabled="status === 'CLOSED'"
          @click="disconnect"
        >
          关闭连接
        </el-button>
      </div>
      <el-descriptions
        :column="2"
        border
      >
        <el-descriptions-item
          label="服务地址"
          :span="2"
        >{{ address }}&amp;token=****</el-descriptions-item>
        <el-descriptions-item label="客户端编号">{{ clientId }}</el-descriptions-item>
        <el-descriptions-item label="连接编号">{{ connectionId || '-' }}</el-descriptions-item>
        <el-descriptions-item label="心跳">注释帧 : ping · 每 {{ heartbeat / 1000 }} 秒</el-descriptions-item>
        <el-descriptions-item label="自动重连">
          间隔 {{ retry / 1000 }} 秒 · 已重连 {{ reconnectCount }} 次
        </el-descriptions-item>
        <el-descriptions-item label="已连接时长">{{ duration }}</el-descriptions-item>
      </el-descriptions>
    </el-card>
    <el-row
      :gutter="12"
      class="mt10"
    >
      <el-col
        :xs="24"
        :sm="9"
      >
        <el-card
          shadow="never"
          header="发送测试事件"
        >
          <el-select
            v-model="toUserId"
            clearable
            filterable
            placeholder="接收人，留空群发"
          >
            <el-option
              v-for="user in users"
              :key="user.id"
              :value="user.id"
              :label="user.nickname"
            />
          </el-select>
          <el-input
            v-model="text"
            class="mt10"
            type="textarea"
            :rows="5"
            maxlength="500"
            show-word-limit
          />
          <el-button
            v-hasPermi="['infra:sse:send']"
            class="mt10"
            type="primary"
            :disabled="!connected || !text.trim()"
            :loading="sending"
            @click="send"
          >
            发送测试事件
          </el-button>
        </el-card>
      </el-col>
      <el-col
        :xs="24"
        :sm="15"
      >
        <el-card shadow="never">
          <div slot="header">
            <el-radio-group
              v-model="filter"
              size="small"
            >
              <el-radio-button label="all">全部 ({{ events.length }})</el-radio-button>
              <el-radio-button label="business">业务 ({{ businessCount }})</el-radio-button>
              <el-radio-button label="system">系统 ({{ events.length - businessCount }})</el-radio-button>
            </el-radio-group>
            <el-button
              type="text"
              @click="events = []"
            >清空记录</el-button>
          </div>
          <el-table
            :data="filteredEvents"
            max-height="500"
          >
            <el-table-column
              prop="time"
              label="时间"
              width="112"
            />
            <el-table-column
              label="事件"
              min-width="140"
            >
              <template slot-scope="{ row }">
                <el-tag :type="row.system ? (row.kind === 'connected' ? 'success' : 'danger') : ''">
                  {{ row.kind }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column
              prop="text"
              label="内容"
              min-width="180"
            />
            <el-table-column
              prop="id"
              label="事件编号"
              min-width="120"
            />
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>
<script>
import { getRefreshToken } from '@/utils/auth'
import { getSimpleUserList } from '@/api/system/user'
import { closeSseConnection, getSseConfig, sendSseDemo } from '@/api/infra/sse'

function parseJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export default {
  name: 'InfraSse',
  data() {
    const key = 'yudao.sse.client-id'
    let clientId = sessionStorage.getItem(key)
    if (!clientId || !/^[\w-]{1,64}$/.test(clientId)) {
      clientId = 'web-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
      sessionStorage.setItem(key, clientId)
    }
    return {
      clientId,
      path: '/infra/sse',
      heartbeat: 25000,
      retry: 5000,
      ready: false,
      connectionId: '',
      status: 'CLOSED',
      reconnectCount: 0,
      openedAt: 0,
      now: Date.now(),
      statusNames: { CLOSED: '未连接', CONNECTING: '连接中', RECONNECTING: '重连中', OPEN: '已连接' },
      events: [],
      receivedIds: [],
      filter: 'all',
      users: [],
      toUserId: undefined,
      text: 'hello sse',
      sending: false
    }
  },
  computed: {
    address() {
      return process.env.VUE_APP_BASE_API + this.path + '/connect?clientId=' + this.clientId
    },
    connected() {
      return this.status === 'OPEN'
    },
    duration() {
      if (!this.connected) return '-'
      const seconds = Math.max(0, Math.floor((this.now - this.openedAt) / 1000))
      return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map((n) => String(n).padStart(2, '0'))
        .join(':')
    },
    businessCount() {
      return this.events.filter((item) => !item.system).length
    },
    filteredEvents() {
      return this.filter === 'all'
        ? this.events
        : this.events.filter((item) => item.system === (this.filter === 'system'))
    }
  },
  async mounted() {
    getSimpleUserList()
      .then(({ data }) => {
        this.users = data || []
      })
      .catch(() => {})
    const { data } = await getSseConfig().catch(() => ({}))
    this.path = data?.ssePath || '/infra/sse'
    this.heartbeat = data?.sseHeartbeatInterval || 25000
    this.retry = data?.sseRetryInterval || 5000
    this.ready = true
  },
  beforeDestroy() {
    this.disconnect()
  },
  deactivated() {
    this.disconnect()
  },
  methods: {
    append(kind, text, id) {
      this.events.unshift({
        kind,
        text,
        id,
        time: new Date().toLocaleTimeString(),
        system: ['connected', 'error', 'close'].includes(kind)
      })
    },
    connect() {
      if (this.source) return
      const token = getRefreshToken()
      if (!token) return this.$message.warning('请先登录')
      const source = new EventSource(this.address + '&token=' + encodeURIComponent(token))
      this.source = source
      this.status = 'CONNECTING'
      this.reconnectCount = 0
      this.timer = setInterval(() => {
        this.now = Date.now()
      }, 1000)
      source.onopen = () => {
        if (source !== this.source) return
        if (this.status === 'RECONNECTING') this.reconnectCount++
        this.status = 'OPEN'
        this.openedAt = Date.now()
      }
      source.addEventListener('connected', (event) => {
        if (source !== this.source) return
        this.connectionId = parseJson(event.data)?.connectionId || ''
        this.append('connected', '连接成功，连接编号：' + this.connectionId)
      })
      source.addEventListener('close', (event) => {
        if (source !== this.source) return
        const data = parseJson(event.data)
        this.append('close', data?.message || data?.reason || event.data)
        if (data?.reconnect === false) this.closeSource()
      })
      source.onmessage = event => {
        if (source === this.source) this.receive(event)
      }
      source.addEventListener('demo-sse-test', source.onmessage)
      source.addEventListener('notice-push', source.onmessage)
      source.onerror = () => {
        if (source !== this.source) return
        if (source.readyState === EventSource.CLOSED) {
          this.closeSource()
          this.append('error', '连接失败，请检查登录状态或确认已配置 yudao.sse.enable=true')
          return
        }
        this.status = 'RECONNECTING'
        this.append('error', '连接中断，将在 ' + this.retry / 1000 + ' 秒后自动重连')
      }
    },
    receive(event) {
      const data = parseJson(event.data)
      const id = data?.eventId || event.lastEventId
      // 服务端重连后重建去重缓存，客户端保留最近的事件编号
      if (id) {
        if (this.receivedIds.includes(id)) return
        this.receivedIds.push(id)
        if (this.receivedIds.length > 256) this.receivedIds.shift()
      }
      const content = parseJson(data?.content)
      let text = data?.content || event.data
      if (content && data.type === 'demo-sse-test') {
        text =
          '【' +
          (content.single ? '单发' : '群发') +
          '】用户编号(' +
          content.fromUserId +
          ')：' +
          content.text
      }
      if (content && data.type === 'notice-push') text = '【系统通知】：' + content.title
      this.append(event.type, text, id)
    },
    closeSource() {
      clearInterval(this.timer)
      this.source?.close()
      this.source = null
      this.status = 'CLOSED'
      this.connectionId = ''
    },
    disconnect() {
      if (!this.source) return
      const id = this.connectionId
      this.closeSource()
      if (id) closeSseConnection(id, this.path).catch(() => {})
      this.append('close', '已主动关闭连接')
    },
    async send() {
      if (this.sending || !this.connected) return
      this.sending = true
      try {
        const { data } = await sendSseDemo({ text: this.text, toUserId: this.toUserId || undefined })
        this.$modal.msgSuccess('发送成功，事件编号：' + data)
      } finally {
        this.sending = false
      }
    }
  }
}
</script>
