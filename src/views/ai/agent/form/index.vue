<template><agent-form
  ref="form"
  @closed="back"
/></template>
<script>
import AgentForm from '../AgentForm.vue'
export default {
  name: 'AiAgentDesign',
  components: { AgentForm },
  mounted() {
    this.$refs.form.open(this.$route.params.id).catch(() => this.back())
  },
  methods: {
    back() {
      if (this.$route.name === 'AiAgentDesign' || this.$route.name === 'AiAgentDesignCreate') {
        this.$router.replace({ name: 'AiAgentConfig' })
      }
    }
  }
}
</script>
