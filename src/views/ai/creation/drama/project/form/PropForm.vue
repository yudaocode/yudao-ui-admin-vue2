<template>
  <el-dialog
    :title="formData.id ? '编辑道具' : '新增道具'"
    :visible.sync="visible"
    width="560px"
  >
    <el-form
      ref="form"
      :model="formData"
      :rules="rules"
      label-width="100px"
    >
      <el-form-item
        label="道具名称"
        prop="title"
      >
        <el-input
          v-model="formData.title"
          maxlength="128"
        />
      </el-form-item>
      <el-form-item label="出图提示词">
        <el-input
          v-model="formData.prompt"
          type="textarea"
          :rows="4"
          maxlength="2000"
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
      <el-form-item label="出现的镜头">
        <el-select
          v-model="formData.shotNumbers"
          multiple
          filterable
          style="width: 100%"
          placeholder="请选择出现的镜头"
        >
          <el-option
            v-for="item in sceneNos"
            :key="item"
            :label="'镜头 ' + item"
            :value="item"
          />
        </el-select>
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
  name: 'AiDramaPropForm',
  props: {
    projectId: { type: [Number, String], required: true },
    sceneNos: { type: Array, default: () => [] }
  },
  data() {
    return {
      visible: false,
      saving: false,
      formData: {},
      rules: { title: [{ required: true, message: '名称不能为空', trigger: 'blur' }] }
    }
  },
  methods: {
    open(asset) {
      const refs = (asset && asset.referenceImages) || {}
      this.formData = {
        id: asset && asset.id,
        title: (asset && asset.title) || '',
        prompt: (asset && asset.prompt) || '',
        referenceImageUrl: refs.referenceImageUrl || '',
        shotNumbers: refs.shotNumbers || []
      }
      this.visible = true
      this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate())
    },
    submit() {
      this.$refs.form.validate((valid) => {
        if (!valid) return
        this.saving = true
        const data = Object.assign({}, this.formData, {
          referenceImages: {
            referenceImageUrl: this.formData.referenceImageUrl,
            shotNumbers: this.formData.shotNumbers
          }
        })
        const action = this.formData.id
          ? DramaAssetApi.updateVisualAsset(data)
          : DramaAssetApi.createVisualAsset(Object.assign({}, data, { projectId: this.projectId }))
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
