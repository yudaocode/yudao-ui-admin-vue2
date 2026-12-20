<template>
  <el-dialog
    :title="formData.id ? '编辑音频' : '新增音频'"
    :visible.sync="visible"
    width="600px"
  >
    <el-form
      ref="form"
      :model="formData"
      :rules="rules"
      label-width="100px"
    >
      <el-form-item
        label="类型"
        prop="type"
      >
        <el-radio-group
          v-model="formData.type"
          :disabled="!!formData.id"
        >
          <el-radio :label="4">配乐</el-radio>
          <el-radio :label="5">参考音频</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        label="名称"
        prop="name"
      >
        <el-input
          v-model="formData.name"
          maxlength="64"
        />
      </el-form-item>
      <el-form-item
        v-if="!formData.id"
        label="音频文件"
        prop="fileUrl"
      >
        <UploadFile
          v-model="formData.fileUrl"
          :file-type="['mp3', 'wav', 'm4a']"
          :file-size="20"
          :limit="1"
        />
      </el-form-item>
      <el-form-item label="使用的镜头">
        <el-select
          v-model="formData.storyboardIds"
          multiple
          style="width: 100%"
        >
          <el-option
            v-for="item in detail.storyboards"
            :key="item.id"
            :label="'#' + item.sceneNo + ' ' + (item.title || '未命名镜头')"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <template v-if="formData.id">
        <el-form-item label="音量">
          <el-input-number
            v-model="formData.volume"
            :min="0"
            :max="2"
            :step="0.1"
            :precision="2"
            controls-position="right"
          />
        </el-form-item>
        <el-form-item label="起始偏移（秒）">
          <el-input-number
            v-model="formData.startOffset"
            :min="0"
            :step="0.5"
            :precision="1"
            controls-position="right"
          />
        </el-form-item>
      </template>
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
  name: 'AiDramaAudioForm',
  props: { detail: { type: Object, required: true }},
  data() {
    return {
      visible: false,
      saving: false,
      formData: {},
      rules: { fileUrl: [{ required: true, message: '音频文件不能为空', trigger: 'change' }] }
    }
  },
  methods: {
    open(audio) {
      this.formData = Object.assign(
        { id: undefined, type: 4, name: '', fileUrl: '', storyboardIds: [], volume: 1, startOffset: 0 },
        audio || {}
      )
      this.formData.storyboardIds = (this.formData.storyboardIds || []).slice()
      this.visible = true
      this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate())
    },
    submit() {
      this.$refs.form.validate((valid) => {
        if (!valid) return
        this.saving = true
        const data = Object.assign({}, this.formData, { projectId: this.detail.project.id })
        const action = data.id ? DramaAssetApi.updateAudio(data) : DramaAssetApi.createAudio(data)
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
