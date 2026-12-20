<template>
  <div class="session-message-parts">
    <div
      v-for="(file, i) in message.attachments"
      :key="'file-' + i"
    >
      <a
        v-if="/^https?:\/\//i.test(file.url)"
        :href="file.url"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ file.name }}
      </a>
      <span v-else>{{ file.name }}</span>
    </div>
    <template v-if="parts.length">
      <div
        v-for="(part, index) in parts"
        :key="index"
        class="message-part"
      >
        <div
          v-if="part.type === 'text' || typeof part === 'string'"
          v-html="renderText(part.text || (typeof part === 'string' ? part : ''))"
        />
        <details v-else-if="part.type === 'reasoning'">
          <summary>思考过程</summary>
          <pre>{{ part.text }}</pre>
        </details>
        <details v-else-if="part.toolCall">
          <summary>工具调用 · {{ part.toolCall.name || part.toolCall.toolName }}</summary>
          <div v-if="part.toolCall.subAgent">
            {{ part.toolCall.subAgent.agentName || '子 Agent' }} ·
            {{ ['生成中', '已完成', '失败', '已停止'][part.toolCall.subAgent.status] || '等待中' }}
            <span v-if="part.toolCall.subAgent.totalTokens != null">{{ part.toolCall.subAgent.totalTokens }} Tokens</span>
          </div>
          <pre>{{ part.toolCall.input }}</pre>
          <pre v-if="part.toolCall.output != null">{{ part.toolCall.output }}</pre>
          <pre v-if="part.toolCall.error">{{ part.toolCall.error }}</pre>
        </details>
        <el-alert
          v-else-if="part.type === 'notice'"
          :title="part.notice?.text || part.text || part.content"
          :closable="false"
        />
        <el-link
          v-else-if="part.type === 'file' && safeUrl(part.url)"
          :href="part.url"
          target="_blank"
          type="primary"
        >
          {{ part.name || '查看附件' }}
        </el-link>
        <pre v-else>{{ part.text || part.content || JSON.stringify(part) }}</pre>
      </div>
    </template>
    <div
      v-else
      v-html="renderText(text)"
    />
  </div>
</template>
<script>
import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
const markdown = new MarkdownIt({ breaks: true })
export default {
  name: 'AiSessionMessageParts',
  props: {
    message: { type: [Object, String], default: () => ({}) }
  },
  computed: {
    parts() {
      if (typeof this.message === 'string') return []
      return Array.isArray(this.message.parts)
        ? this.message.parts.filter((part) => part && part.type !== 'compaction')
        : []
    },
    text() {
      if (typeof this.message === 'string') return this.message
      return this.message.content || this.message.text || ''
    }
  },
  methods: {
    safeUrl(url) {
      return /^https?:\/\//i.test(url)
    },
    renderText(text) {
      return DOMPurify.sanitize(markdown.render(String(text || '')), { USE_PROFILES: { html: true }})
    }
  }
}
</script>
<style scoped>
.message-part pre,
.session-message-parts > pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font: inherit;
}
.message-part {
  margin-bottom: 4px;
}
</style>
