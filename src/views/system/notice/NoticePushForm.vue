<template>
  <el-dialog
    title="选择推送方式"
    width="560px"
    :visible.sync="visible"
    :show-close="!loading"
    :close-on-click-modal="false"
    :close-on-press-escape="!loading"
    append-to-body
  >
    <p>推送方式只影响本次通知，客户端需已建立对应协议的连接。</p>
    <el-radio-group v-model="mode">
      <el-card
        v-for="item in modes"
        :key="item.value"
        shadow="never"
        class="mb8"
        @click.native="mode = item.value"
      >
        <el-radio :label="item.value">{{ item.label }} 推送</el-radio>
        <el-link
          type="primary"
          :href="item.url"
          target="_blank"
          @click.native.stop
        >
          {{ item.label }} 文档
        </el-link>
        <p>{{ item.description }}</p>
      </el-card>
    </el-radio-group>
    <span slot="footer">
      <el-button
        :disabled="loading"
        @click="visible = false"
      >取消</el-button>
      <el-button
        type="primary"
        :loading="loading"
        @click="submit"
      >确认推送</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { getSseConfig } from '@/api/infra/sse'
import { pushNotice } from '@/api/system/notice'

const PUSH_MODE_KEY = 'yudao.push.mode'

export default {
  name: 'SystemNoticePushForm',
  data() {
    return {
      visible: false,
      loading: false,
      noticeId: undefined,
      mode: 'WEBSOCKET',
      modes: [
        {
          label: 'WebSocket',
          value: 'WEBSOCKET',
          description: '全双工长连接，适合双向通信，通过 ping/pong 保持连接。',
          url: 'https://doc.iocoder.cn/websocket/'
        },
        {
          label: 'SSE',
          value: 'SSE',
          description: '基于 HTTP 的服务端单向推送，EventSource 支持自动重连。',
          url: 'https://doc.iocoder.cn/sse/'
        }
      ]
    }
  },
  methods: {
    async open(id) {
      if (this.loading) return
      this.loading = true
      try {
        const { data } = await getSseConfig()
        const last = localStorage.getItem(PUSH_MODE_KEY) === 'SSE' ? 'SSE' : 'WEBSOCKET'
        const other = last === 'SSE' ? 'WEBSOCKET' : 'SSE'
        const enabled = { WEBSOCKET: data?.websocketEnabled, SSE: data?.sseEnabled }
        this.mode = !enabled[last] && enabled[other] ? other : last
        this.noticeId = id
        this.visible = true
      } catch (error) {
        console.error('获取推送配置失败', error)
      } finally {
        this.loading = false
      }
    },
    async submit() {
      if (this.loading) return
      this.loading = true
      try {
        await pushNotice(this.noticeId, this.mode)
        localStorage.setItem(PUSH_MODE_KEY, this.mode)
        this.visible = false
        this.$modal.msgSuccess('推送成功')
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
