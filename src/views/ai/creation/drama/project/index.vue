<template>
  <div class="app-container">
    <MyList
      @edit="openForm"
      @create="openForm()"
      @market="$router.push({ name: 'AiDramaMarket' })"
    />
  </div>
</template>
<script>
import MyList from './components/MyList.vue'
export default {
  name: 'AiDramaProject',
  components: { MyList },
  methods: {
    openForm(id) {
      this.$router.push({
        name: id ? 'AiDramaProject' : 'AiDramaProjectCreate',
        params: id ? { id } : undefined
      })
    }
  }
}
</script>
