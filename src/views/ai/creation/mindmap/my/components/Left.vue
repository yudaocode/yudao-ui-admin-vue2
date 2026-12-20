<template>
  <el-card class="mindmap-left">
    <div class="title">思维导图创作中心</div>
    <el-tabs v-model="activeTab">
      <el-tab-pane
        label="AI 生成"
        name="ai"
      >
        <el-form label-position="top">
          <el-form-item label="您的需求">
            <el-input
              v-model="prompt"
              type="textarea"
              :rows="8"
              placeholder="输入主题或文章"
            />
          </el-form-item>
          <el-button
            type="primary"
            :disabled="!prompt.trim()"
            @click="$emit('submit', { prompt })"
          >
            智能生成思维导图
          </el-button>
        </el-form>
      </el-tab-pane>
      <el-tab-pane
        label="已有 Markdown"
        name="markdown"
      >
        <el-input
          v-model="markdown"
          type="textarea"
          :rows="12"
        />
        <el-button
          type="primary"
          @click="$emit('directGenerate', markdown)"
        >直接生成</el-button>
      </el-tab-pane>
    </el-tabs>
  </el-card>
</template>
<script>
export default {
  name: 'AiMindmapLeft',
  props: { isGenerating: { type: Boolean, default: false }},
  data() {
    return { activeTab: 'ai', prompt: '', markdown: '' }
  }
}
</script>
