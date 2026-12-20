<template>
  <div class="app-container">
    <el-tabs v-model="activeTab">
      <el-tab-pane
        label="项目管理"
        name="project"
      />
      <el-tab-pane
        label="生成任务"
        name="task"
      />
    </el-tabs>
    <project-list v-if="activeTab === 'project'" />
    <task-list v-else />
  </div>
</template>
<script>
import ProjectList from './ProjectList.vue'
import TaskList from './TaskList.vue'
export default {
  name: 'AiDramaManager',
  components: { ProjectList, TaskList },
  data() {
    return { activeTab: 'project' }
  }
}
</script>
