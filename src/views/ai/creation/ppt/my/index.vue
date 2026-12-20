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
        >生成PPT</el-button>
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
        label="标题"
        prop="title"
        min-width="180"
      />
      <el-table-column
        label="提示词"
        prop="prompt"
        min-width="240"
      />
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
        width="265"
      >
        <template slot-scope="scope">
          <el-button
            type="text"
            @click="preview(scope.row.id)"
          >预览</el-button>
          <el-button
            v-if="scope.row.status === 30"
            type="text"
            @click="resume(scope.row.id)"
          >
            继续生成
          </el-button>
          <template v-if="scope.row.status === 20">
            <el-button
              v-for="format in ['pptx', 'pdf']"
              :key="format"
              type="text"
              @click="exportFile(scope.row, format)"
            >
              导出{{ format.toUpperCase() }}
            </el-button>
          </template>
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
    <el-dialog
      v-if="detail"
      :title="detail.title"
      :visible.sync="visible"
      width="70%"
    >
      <section
        v-for="slide in detail.slides"
        :key="slide.index"
      >
        <h3>{{ slide.index }}. {{ slide.title || slide.theme }}</h3>
        <p
          v-for="(text, i) in slide.points"
          :key="i"
        >{{ text }}</p>
        <el-image
          v-if="slide.imageUrl"
          :src="slide.imageUrl"
          style="max-width: 100%"
        />
        <p v-if="slide.errorMessage">{{ slide.errorMessage }}</p>
        <el-button
          v-if="detail.status !== 10"
          @click="redraw(slide)"
        >重绘</el-button>
        <el-button
          v-for="(image, i) in slide.images"
          :key="image.url"
          :disabled="image.url === slide.imageUrl || detail.status === 10"
          @click="switchVersion(slide, image.url)"
        >
          版本 {{ i + 1 }}
        </el-button>
      </section>
    </el-dialog>
    <Pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNo"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    <creation-generate-dialog
      ref="generate"
      title="生成PPT"
      kind="ppt"
      :generate="generate"
    />
  </div>
</template>
<script>
import { saveAs } from 'file-saver'
import { PptApi } from '@/api/ai/creation/ppt'
import CreationGenerateDialog from '@/views/ai/creation/CreationGenerateDialog.vue'
export default {
  name: 'AiPpt',
  components: { CreationGenerateDialog },
  data() {
    return {
      statusNames: { 10: '进行中', 20: '已完成', 30: '已失败' },
      loading: false,
      list: [],
      detail: null,
      visible: false,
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
    this.stopPolling()
  },
  beforeDestroy() {
    this.stopPolling()
  },
  created() {
    this.getList()
  },
  methods: {
    async preview(id) {
      this.detail = (await PptApi.getPptMy(id)).data
      this.visible = !!this.detail
    },
    async resume(id) {
      await PptApi.resumePptMy(id)
      await this.getList()
    },
    async exportFile(row, format) {
      const blob = await PptApi.exportPptMy(row.id, format)
      saveAs(blob, row.title + '.' + format)
    },
    async redraw(slide) {
      const input = await this.$prompt('生图提示词', '重绘', {
        inputValue: slide.imagePrompt,
        inputPattern: /\S/
      }).catch(() => null)
      if (!input) return
      await PptApi.redrawSlideMy({ id: this.detail.id, slideIndex: slide.index, prompt: input.value })
      this.visible = false
      await this.getList()
    },
    async switchVersion(slide, imageUrl) {
      const id = this.detail.id
      await PptApi.updateSlideImageMy({ id, slideIndex: slide.index, imageUrl })
      await this.preview(id)
      await this.getList()
    },
    openGenerate() {
      this.$refs.generate.open()
    },
    generate(data) {
      return PptApi.generatePpt(data).then(() => {
        this.$modal.msgSuccess('已提交生成')
        this.getList()
      })
    },
    stopPolling() {
      this.paused = true
      clearTimeout(this.timer)
    },
    getList(quiet = false) {
      clearTimeout(this.timer)
      const query = this.queryParams
      const page = query.pageNo
      const size = query.pageSize
      const current = () =>
        !this._isDestroyed && query === this.queryParams && page === query.pageNo && size === query.pageSize
      if (quiet !== true) {
        this.loading = true
        this.pollFailures = 0
      }
      return PptApi.getPptMyPage(query, quiet === true)
        .then(({ data }) => {
          if (!current()) return
          this.list = data?.list || data?.records || []
          this.total = data?.total || 0
          this.pollFailures = 0
        })
        .catch(() => {
          if (current()) this.pollFailures = (this.pollFailures || 0) + 1
        })
        .finally(() => {
          if (!current()) return
          this.loading = false
          clearTimeout(this.timer)
          if (!this.paused && this.pollFailures < 3 && this.list.some((row) => [10].includes(row.status))) {
            this.timer = setTimeout(() => this.getList(true), 5000)
          }
        })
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
        .then(() => PptApi.deletePptMy(id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
