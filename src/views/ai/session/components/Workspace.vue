<template>
  <el-dialog
    title="工作空间"
    width="760px"
    append-to-body
    :visible.sync="visible"
    :close-on-click-modal="false"
  >
    <section v-loading="loading">
      <el-alert
        v-if="info.reason"
        :title="info.reason"
        :closable="false"
      />
      <div
        v-if="info.writable"
        class="toolbar"
      >
        <el-input
          v-model="directory"
          clearable
          size="small"
          placeholder="目标目录，默认根目录"
        />
        <el-checkbox v-model="unzip">解压 ZIP</el-checkbox>
        <el-upload
          action=""
          :show-file-list="false"
          :auto-upload="false"
          :on-change="upload"
        >
          <el-button
            size="small"
            type="primary"
            :disabled="loading"
          >上传文件</el-button>
        </el-upload>
      </div>
      <el-table
        :data="info.files || []"
        max-height="380"
        @selection-change="selected = $event.map((row) => row.path)"
      >
        <el-table-column
          type="selection"
          width="48"
        />
        <el-table-column
          prop="path"
          label="路径"
          show-overflow-tooltip
        />
        <el-table-column
          prop="size"
          label="字节"
          width="100"
        />
        <el-table-column
          label="操作"
          width="95"
        >
          <template slot-scope="{ row }">
            <el-button
              v-if="!row.directory"
              type="text"
              @click="download(row)"
            >下载</el-button>
          </template>
        </el-table-column>
      </el-table>
    </section>
    <div slot="footer">
      <el-button
        :disabled="loading"
        @click="open"
      >刷新</el-button>
      <el-button
        :disabled="loading || !info.available"
        @click="download()"
      >
        {{ selected.length ? '打包选中' : '打包全部' }}
      </el-button>
      <el-button
        v-if="info.writable"
        type="danger"
        :disabled="loading || !selected.length"
        @click="remove(false)"
      >
        删除选中
      </el-button>
      <el-button
        v-if="info.writable"
        type="danger"
        plain
        :disabled="loading || !info.available"
        @click="remove(true)"
      >
        清空
      </el-button>
    </div>
  </el-dialog>
</template>
<script>
import * as api from '@/api/ai/session/workspace'
import { saveAs } from 'file-saver'
export default {
  name: 'AiSessionWorkspace',
  props: { sessionId: { type: [Number, String], required: true }},
  data() {
    return { visible: false, loading: false, info: {}, selected: [], directory: '', unzip: false }
  },
  methods: {
    async open() {
      if (this.loading) return
      this.visible = true
      this.loading = true
      this.selected = []
      try {
        this.info = (await api.getSessionWorkspaceMy(this.sessionId)).data || {}
      } finally {
        this.loading = false
      }
    },
    async upload(file) {
      if (
        this.loading ||
        !(await this.$confirm('同名文件将被覆盖，确定上传？')
          .then(() => true)
          .catch(() => false))
      ) { return }
      this.loading = true
      try {
        await api.uploadSessionWorkspaceFileMy(this.sessionId, this.directory, this.unzip, file.raw)
      } finally {
        this.loading = false
      }
      if (this.visible) await this.open()
    },
    async remove(all) {
      if (
        !(await this.$confirm(all ? '确认清空本会话全部文件？' : '确认删除所选文件和目录？')
          .then(() => true)
          .catch(() => false))
      ) { return }
      this.loading = true
      try {
        if (all) await api.clearSessionWorkspaceMy(this.sessionId)
        else await api.deleteSessionWorkspaceFileListMy(this.sessionId, this.selected)
      } finally {
        this.loading = false
      }
      if (this.visible) await this.open()
    },
    async download(row) {
      const blob = row
        ? await api.downloadSessionWorkspaceFileMy(this.sessionId, row.path)
        : await api.downloadSessionWorkspaceZipMy(this.sessionId, this.selected)
      saveAs(blob, row ? row.path.split('/').pop() : '工作空间.zip')
    }
  }
}
</script>
<style scoped>
.toolbar {
  display: flex;
  gap: 16px;
  align-items: center;
  margin: 8px 0;
}
</style>
