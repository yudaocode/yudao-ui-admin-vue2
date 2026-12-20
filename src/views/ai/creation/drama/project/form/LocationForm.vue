<template>
  <el-dialog
    :title="formData.id ? '编辑场景' : '新增场景'"
    :visible.sync="visible"
    width="600px"
  >
    <el-form
      ref="form"
      :model="formData"
      :rules="rules"
      label-width="90px"
    >
      <el-form-item
        label="场景名称"
        prop="name"
      >
        <el-input
          v-model="formData.name"
          maxlength="64"
        />
      </el-form-item>
      <el-form-item label="场景设定">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          maxlength="2000"
        />
      </el-form-item>
      <el-form-item label="可站位置">
        <el-select
          v-model="formData.availableSlots"
          multiple
          filterable
          allow-create
          default-first-option
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="有群演"><el-switch v-model="formData.crowd" /></el-form-item>
      <el-form-item
        v-if="formData.crowd"
        label="群演描述"
      >
        <el-input
          v-model="formData.crowdDescription"
          maxlength="500"
        />
      </el-form-item>
      <el-form-item label="参考图">
        <UploadImg
          v-model="formData.referenceImageUrl"
          height="96px"
          width="96px"
          :file-size="10"
        />
      </el-form-item>
      <el-form-item
        v-if="currentLocation && currentLocation.imageUrls && currentLocation.imageUrls.length"
        label="选用候选"
      >
        <div class="candidate-list">
          <div
            v-for="(url, index) in currentLocation.imageUrls"
            :key="url + index"
            class="candidate"
            :class="{ selected: formData.selectedIndex === index }"
            @click="formData.selectedIndex = index"
          >
            <el-image
              :src="url"
              fit="cover"
            />
            <i
              class="el-icon-circle-close"
              @click.stop="deleteCandidate(index)"
            />
          </div>
        </div>
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        :loading="saving"
        @click="submit"
      >确定</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { DramaAssetApi } from '@/api/ai/creation/drama/asset'
export default {
  name: 'AiDramaLocationForm',
  props: {
    projectId: { type: [Number, String], required: true },
    locations: { type: Array, default: () => [] }
  },
  data() {
    return {
      visible: false,
      saving: false,
      formData: {},
      rules: { name: [{ required: true, message: '名称不能为空', trigger: 'blur' }] }
    }
  },
  computed: {
    currentLocation() {
      return this.locations.find((item) => item.id === this.formData.id)
    }
  },
  methods: {
    open(location) {
      this.formData = Object.assign(
        {
          id: undefined,
          name: '',
          description: '',
          crowd: false,
          crowdDescription: '',
          availableSlots: [],
          referenceImageUrl: '',
          selectedIndex: undefined
        },
        location || {}
      )
      this.visible = true
      this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate())
    },
    deleteCandidate(index) {
      return this.$modal
        .confirm('删除这张候选图后，可通过撤销恢复，是否继续？')
        .then(() => DramaAssetApi.deleteLocationCandidate(this.formData.id, index))
        .then(() => {
          this.$message.success('删除成功')
          this.$emit('success')
        })
        .catch(() => {})
    },
    submit() {
      this.$refs.form.validate((valid) => {
        if (!valid) return
        this.saving = true
        const action = this.formData.id
          ? DramaAssetApi.updateLocation(this.formData)
          : DramaAssetApi.createLocation(Object.assign({}, this.formData, { projectId: this.projectId }))
        action
          .then(() => {
            this.$message.success('保存成功')
            this.visible = false
            this.$emit('success')
          })
          .finally(() => {
            this.saving = false
          })
      })
    }
  }
}
</script>
<style scoped>
.candidate-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.candidate {
  position: relative;
  padding: 2px;
  cursor: pointer;
}
.candidate .el-image {
  width: 80px;
  height: 80px;
  display: block;
}
.candidate i {
  position: absolute;
  top: 3px;
  right: 3px;
  color: #f56c6c;
}
.candidate.selected {
  outline: 2px solid #409eff;
}
</style>
