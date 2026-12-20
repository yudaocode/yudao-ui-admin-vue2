<template>
  <div class="app-container">
    <el-page-header @back="$router.back()">
      <span slot="content">技能文件管理</span>
    </el-page-header>
    <el-row
      :gutter="16"
      class="file-layout"
    >
      <el-col :span="8">
        <el-card shadow="never">
          <div slot="header">
            <span>文件列表</span>
            <el-button
              type="text"
              class="pull-right"
              @click="loadFiles"
            >刷新</el-button>
          </div>
          <div v-if="!readonly">
            <el-button
              size="mini"
              @click="createFile(1)"
            >新增目录</el-button>
            <el-button
              size="mini"
              @click="createFile(2)"
            >新增文件</el-button>
          </div>
          <div v-if="focused && !focused.locked && !readonly && !saving">
            <el-button
              type="text"
              @click="rename"
            >重命名</el-button>
            <el-button
              type="text"
              @click="
                parentId = 0
                moveVisible = true
              "
            >
              移动
            </el-button>
            <el-button
              type="text"
              @click="remove"
            >删除</el-button>
            <el-dialog
              title="移动到"
              :visible.sync="moveVisible"
              append-to-body
            >
              <el-select v-model="parentId">
                <el-option
                  :value="0"
                  label="根目录"
                />
                <el-option
                  v-for="item in folders"
                  :key="item.id"
                  :disabled="blockedFolders.has(String(item.id))"
                  :label="item.name"
                  :value="item.id"
                />
              </el-select>
              <el-button
                type="primary"
                @click="move"
              >确定</el-button>
            </el-dialog>
          </div>
          <el-tree
            :data="files"
            node-key="id"
            :props="treeProps"
            @node-click="selectFile"
          />
          <el-empty
            v-if="!files.length"
            description="暂无文件"
          />
        </el-card>
      </el-col>
      <el-col :span="16">
        <el-card shadow="never">
          <div slot="header">
            <template
              v-if="
                !readonly && selected && selected.name === 'SKILL.md' && String(selected.parentId) === '0'
              "
            >
              <el-button
                size="mini"
                @click="draft(false)"
              >生成草稿</el-button>
              <el-button
                size="mini"
                @click="draft(true)"
              >优化草稿</el-button>
            </template>
            <span>{{ selected ? selected.name : '请选择文件' }}</span>
            <el-button
              v-if="selected && !readonly"
              type="primary"
              size="mini"
              class="pull-right"
              :loading="saving"
              @click="saveFile"
            >
              保存
            </el-button>
          </div>
          <el-input
            v-if="selected && selected.type !== 1"
            v-model="content"
            type="textarea"
            :rows="24"
            :readonly="readonly || saving"
            spellcheck="false"
          />
          <el-empty
            v-else
            description="请选择左侧文件"
          />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>
<script>
import { checkPermi } from '@/utils/permission'
import { SkillApi, SkillFileApi } from '@/api/ai/skill'
export default {
  name: 'AiSkillFile',
  beforeRouteUpdate(to, from, next) {
    this.confirmLeave(next)
  },
  beforeRouteLeave(to, from, next) {
    this.confirmLeave(next)
  },
  data() {
    return {
      skillId: undefined,
      skill: null,
      readonly: false,
      files: [],
      selected: null,
      drafts: {},
      original: '',
      folders: [],
      folder: 0,
      focused: null,
      moveVisible: false,
      parentId: 0,
      content: '',
      saving: false,
      treeProps: { label: 'name', children: 'children' }
    }
  },
  computed: {
    blockedFolders() {
      const ids = new Set()
      const collect = (node) => {
        ids.add(String(node.id))
        node.children?.forEach(collect)
      }
      if (this.focused) collect(this.focused)
      return ids
    }
  },
  watch: {
    '$route.fullPath'() {
      if (this.$route.name === 'AiSkillFile') {
        Object.assign(this.$data, this.$options.data.call(this))
        this.init()
      }
    }
  },
  created() {
    this.init()
  },
  methods: {
    confirmLeave(next) {
      this.remember()
      if (this.saving) return next(false)
      if (!Object.keys(this.drafts).length) return next()
      this.$confirm('存在未保存的文件，确定离开？')
        .then(() => next())
        .catch(() => next(false))
    },
    init() {
      if (this.$route.query.from === 'manager' && !checkPermi(['ai:skill:publish'])) {
        this.readonly = true
        this.files = []
        this.content = ''
        this.selected = null
        return this.$message.warning('没有技能审核权限')
      }
      this.skillId = this.$route.params.skillId || this.$route.query.skillId
      this.readonly = !checkPermi(['ai:skill:update']) || this.$route.query.readonly === 'true'
      this.loadSkill()
      this.loadFiles()
    },
    loadSkill() {
      if (this.skillId) {
        SkillApi.getSkill(this.skillId).then((response) => {
          this.skill = response.data || {}
        })
      }
    },
    loadFiles() {
      if (!this.skillId) return
      return SkillFileApi.getSkillFileList(this.skillId).then((response) => {
        const data = response.data || {}
        const rows = data.list || data || []
        const tree = new Map(rows.map((item) => [String(item.id), { ...item, children: [] }]))
        if (this.focused) this.focused = tree.get(String(this.focused.id)) || null
        this.folders = rows.filter((item) => item.type === 1)
        this.files = []
        for (const item of tree.values()) {
          const parent = tree.get(String(item.parentId))
          if (parent) parent.children.push(item)
          else this.files.push(item)
        }
      })
    },
    async draft(optimize) {
      if (optimize && !this.content.trim()) return this.$message.warning('请先填写内容')
      const input = await this.$prompt('请输入需求说明', optimize ? '优化草稿' : '生成草稿').catch(() => null)
      if (!input || this.saving) return
      this.saving = true
      try {
        const selected = this.selected
        const data = { skillId: this.skillId, requirement: input.value }
        const result = optimize
          ? await SkillApi.optimizeSkillDraft({ ...data, content: this.content })
          : await SkillApi.generateSkillDraft(data)
        if (
          this.selected === selected &&
          (await this.$confirm(
            this.$createElement(
              'pre',
              { style: { whiteSpace: 'pre-wrap', maxHeight: '45vh', overflow: 'auto' }},
              result.data
            ),
            '使用以下生成结果替换编辑区内容？保存后生效。'
          ).catch(() => false))
        ) {
          this.content = result.data
        }
      } finally {
        this.saving = false
      }
    },
    async createFile(type) {
      const input = await this.$prompt('请输入名称', type === 1 ? '新增目录' : '新增文件').catch(() => null)
      if (!input) return
      await SkillFileApi.createSkillFile({
        type,
        skillId: this.skillId,
        parentId: this.folder || 0,
        name: input.value
      })
      this.loadFiles()
    },
    selectFile(node) {
      if (this.saving) return
      this.focused = node
      if (node) this.folder = node.type === 1 ? node.id : node.parentId
      if (!node || node.type === 1) return
      this.remember()
      this.selected = null
      this.pending = node
      this.content = ''
      SkillFileApi.getSkillFile(node.id).then((response) => {
        const data = response.data || {}
        if (this.pending === node) {
          this.selected = node
          this.original = data.content || ''
          this.content = this.drafts[node.id] ?? this.original
        }
      })
    },
    remember() {
      if (!this.selected) return
      if (this.content === this.original) this.$delete(this.drafts, this.selected.id)
      else this.$set(this.drafts, this.selected.id, this.content)
    },
    async rename() {
      const { id, name } = this.focused
      const input = await this.$prompt('新名称', '重命名', { inputValue: name }).catch(() => null)
      if (!input?.value) return
      await SkillFileApi.renameSkillFile({ id, name: input.value })
      this.focused.name = input.value
      this.loadFiles()
    },
    async move() {
      if (this.blockedFolders.has(String(this.parentId))) return
      await SkillFileApi.moveSkillFile({ id: this.focused.id, parentId: this.parentId })
      this.moveVisible = false
      this.focused.parentId = this.parentId
      this.folder = this.focused.type === 1 ? this.focused.id : this.parentId
      this.loadFiles()
    },
    async remove() {
      this.remember()
      if (
        !(await this.$confirm('确认删除选中项及其内容？')
          .then(() => true)
          .catch(() => false))
      ) {
        return
      }
      await SkillFileApi.deleteSkillFile(this.focused.id)
      const clear = (item) => {
        this.$delete(this.drafts, item.id)
        if (this.selected?.id === item.id) this.selected = null
        if (this.pending?.id === item.id) this.pending = null
        for (const child of item.children || []) clear(child)
      }
      clear(this.focused)
      this.focused = null
      this.folder = 0
      this.loadFiles()
    },
    saveFile() {
      this.saving = true
      return SkillFileApi.updateSkillFileContent({ id: this.selected.id, content: this.content })
        .then(() => {
          this.original = this.content
          this.$delete(this.drafts, this.selected.id)
          this.$modal.msgSuccess('保存成功')
        })
        .finally(() => {
          this.saving = false
        })
    }
  }
}
</script>
<style scoped>
.file-layout {
  margin-top: 16px;
}
.pull-right {
  float: right;
}
</style>
