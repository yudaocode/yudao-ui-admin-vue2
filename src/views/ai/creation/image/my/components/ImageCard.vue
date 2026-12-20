<template>
  <div class="image-card">
    <el-image
      v-if="image.picUrl"
      :src="image.picUrl"
      :preview-src-list="[image.picUrl]"
      fit="cover"
    />
    <div
      v-else
      class="empty"
    >
      {{ image.status === 10 ? '生成中 ' + (image.progress || 0) + '%' : image.errorMessage || '暂无图片' }}
    </div>
    <div class="info">
      <div class="prompt">{{ image.prompt || '（无提示词）' }}</div>
      <el-button
        v-for="button in actions"
        :key="button.customId"
        size="mini"
        :disabled="busy"
        @click="act(button)"
      >
        {{ button.label || button.emoji || '局部重绘' }}
      </el-button>
      <el-button
        v-if="scope === 'mine'"
        type="text"
        @click="$emit('delete', image)"
      >删除</el-button>
    </div>
  </div>
</template>
<script>
import { ImageApi } from '@/api/ai/creation/image'
export default {
  name: 'AiImageCard',
  props: { image: { type: Object, default: () => ({}) }, scope: { type: String, default: 'mine' }},
  data() {
    return { busy: false }
  },
  computed: {
    actions() {
      if (this.scope !== 'mine') return []
      return (this.image.midjourneyOptions?.buttons || []).filter(
        (b) => b.customId && !b.customId.includes('CustomZoom')
      )
    }
  },
  methods: {
    async act({ customId }) {
      if (this.busy) return
      this.busy = true
      const { id, prompt } = this.image
      try {
        if (customId.includes('Inpaint')) {
          const mask = await this.$prompt('请输入黑底白色重绘区域的蒙版图片地址', '局部重绘', {
            inputPattern: /^https?:\/\/.+/,
            inputErrorMessage: '请输入有效地址'
          }).catch(() => null)
          if (!mask) return
          const text = await this.$prompt('请输入重绘提示词', '局部重绘', {
            inputValue: prompt,
            inputPattern: /\S/
          }).catch(() => null)
          if (!text) return
          await ImageApi.midjourneyModal({ id, prompt: text.value, maskUrl: mask.value })
        } else {
          await ImageApi.midjourneyAction({ id, customId })
        }
        this.$emit('acted')
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
<style scoped>
.image-card {
  overflow: hidden;
  border: 1px solid #ebeef5;
  border-radius: 8px;
}
.image-card .el-image {
  display: block;
  width: 100%;
  height: 200px;
}
.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #909399;
}
.info {
  padding: 10px;
}
.prompt {
  min-height: 36px;
}
</style>
