<template>
  <div
    v-show="current"
    class="speech-player"
  >
    <span>{{ current && current.inputText }}</span>
    <audio
      ref="audio"
      :src="current && current.audioUrl"
      controls
      @ended="$emit('ended')"
    />
    <el-button
      type="text"
      @click="$emit('close')"
    >关闭</el-button>
  </div>
</template>
<script>
export default { name: 'AiSpeechPlayer', props: { current: { type: Object, default: null }}}
</script>
<style scoped>
.speech-player {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 10px 16px;
  border-top: 1px solid #ebeef5;
}
</style>
