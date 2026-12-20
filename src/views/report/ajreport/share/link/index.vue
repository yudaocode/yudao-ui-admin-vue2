<template>
  <!-- 切换分享时销毁旧会话，避免迟到的令牌续期影响新分享 -->
  <ShareSession :key="$route.params.shareCode" />
</template>

<script>
import ShareSession from './ShareSession.vue'

export default {
  name: 'ReportAjShareLink',
  components: { ShareSession }
}
</script>
