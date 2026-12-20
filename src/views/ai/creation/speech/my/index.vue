<template>
  <div class="app-container">
    <el-form
      ref="queryForm"
      :model="queryParams"
      :inline="true"
      size="small"
      @submit.native.prevent
    >
      <el-form-item>
        <el-button
          type="success"
          icon="el-icon-plus"
          @click="openGenerate"
        >生成语音</el-button>
      </el-form-item>
    </el-form>
    <el-table
      v-loading="loading"
      :data="list"
      stripe
      :show-overflow-tooltip="true"
    >
      <el-table-column
        label="编号"
        prop="id"
        width="90"
      />
      <el-table-column
        label="朗读文本"
        prop="inputText"
        min-width="180"
      />
      <el-table-column
        label="模型"
        prop="model"
        min-width="240"
      />
      <el-table-column
        label="作品"
        min-width="320"
      >
        <template slot-scope="{ row }">
          <audio
            v-if="row.audioUrl"
            controls
            preload="none"
            :src="row.audioUrl"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="状态"
        prop="status"
        width="110"
      >
        <template slot-scope="{ row }">
          <span :title="row.errorMessage">{{ statusNames[row.status] || row.status }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        prop="createTime"
        width="180"
      >
        <template slot-scope="{ row }">{{ parseTime(row.createTime) || '-' }}</template>
      </el-table-column>
      <el-table-column
        label="操作"
        width="100"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            size="mini"
            :disabled="scope.row.status === 10"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <creation-generate-dialog
      ref="generate"
      title="生成语音"
      kind="speech"
      :generate="generate"
    />
  </div>
</template>
<script>
import { SpeechApi } from '@/api/ai/creation/speech'
import CreationGenerateDialog from '@/views/ai/creation/CreationGenerateDialog.vue'
export default {
  name: 'AiSpeech',
  components: { CreationGenerateDialog },
  data() {
    return {
      statusNames: { 10: '进行中', 20: '已完成', 30: '已失败' },
      loading: false,
      list: [],
      total: 0,
      queryParams: { pageNo: 1, pageSize: 10 }
    }
  },
  activated() {
    if (this.paused) {
      this.paused = false
      this.getList()
    }
  },
  deactivated() {
    this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
    this.stopPolling()
  },
  beforeDestroy() {
    this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
    this.stopPolling()
  },
  created() {
    this.getList()
  },
  methods: {
    openGenerate() {
      this.$refs.generate.open()
    },
    generate(data) {
      return SpeechApi.generateSpeech(data).then(() => {
        this.$modal.msgSuccess('已提交生成')
        this.getList()
      })
    },
    stopPolling() {
      this.paused = true
      clearTimeout(this.timer)
    },
    async getList() {
      clearTimeout(this.timer)
      this.list = []
      const current = this.list
      this.loading = true
      try {
        const { data } = await SpeechApi.getSpeechMyPage(this.queryParams)
        if (this._isDestroyed || this.paused || current !== this.list) return
        this.total = data?.total || 0
        current.push(...(data?.list || data?.records || []))
        this.schedulePoll(current, new Map())
      } catch {
        if (current === this.list) this.total = 0
      } finally {
        if (current === this.list) this.loading = false
      }
    },
    schedulePoll(rows, failures) {
      if (this.paused || this._isDestroyed || rows !== this.list) return
      // 单条语音连续失败三次后暂停查询，不影响其它作品
      const pending = rows.filter((row) => row.status === 10 && (failures.get(row.id) || 0) < 3)
      if (!pending.length) return
      this.timer = setTimeout(async() => {
        await Promise.all(
          pending.map(async(row) => {
            try {
              const { data } = await SpeechApi.getSpeechMy(row.id, true)
              if (!data) throw new Error('未找到语音记录')
              if (this.paused || this._isDestroyed || rows !== this.list) return
              failures.delete(row.id)
              this.$set(rows, rows.indexOf(row), { ...row, ...data })
            } catch {
              failures.set(row.id, (failures.get(row.id) || 0) + 1)
            }
          })
        )
        this.schedulePoll(rows, failures)
      }, 5000)
    },
    handleQuery() {
      this.queryParams.pageNo = 1
      this.getList()
    },
    resetQuery() {
      this.$refs.queryForm.resetFields()
      this.handleQuery()
    },
    handleDelete(id) {
      this.$modal
        .confirm('确认删除该作品吗？')
        .then(() => SpeechApi.deleteSpeechMy(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
