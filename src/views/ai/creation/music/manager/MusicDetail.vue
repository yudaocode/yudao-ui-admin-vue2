<template>
  <el-dialog
    title="音乐详情"
    :visible.sync="visible"
    width="720px"
  >
    <el-descriptions
      :column="2"
      border
    >
      <el-descriptions-item label="编号">{{ music.id || '-' }}</el-descriptions-item>
      <el-descriptions-item label="模型">{{ music.model || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="提示词"
        :span="2"
      >{{ music.prompt || '-' }}</el-descriptions-item>
      <el-descriptions-item label="状态">
        {{ music.status === undefined ? '-' : music.status }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">{{ music.createTime || '-' }}</el-descriptions-item>
      <el-descriptions-item
        label="音频"
        :span="2"
      >
        <audio
          v-if="music.audioUrl"
          :src="music.audioUrl"
          controls
          style="width: 100%"
        />
        <span v-else>-</span>
      </el-descriptions-item>
    </el-descriptions>
    <span slot="footer"><el-button @click="visible = false">关闭</el-button></span>
  </el-dialog>
</template>
<script>
export default {
  name: 'AiMusicDetail',
  props: { value: { type: Object, default: () => ({}) }},
  data() {
    return { visible: false, music: {}}
  },
  methods: {
    open(music) {
      this.music = music || {}
      this.visible = true
    }
  }
}
</script>
