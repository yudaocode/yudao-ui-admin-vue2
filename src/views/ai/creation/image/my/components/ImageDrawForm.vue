<template>
  <el-form
    ref="form"
    :model="formData"
    label-width="90px"
    @submit.native.prevent="submit"
  >
    <el-form-item
      label="画面描述"
      prop="prompt"
    >
      <el-input
        v-model="formData.prompt"
        type="textarea"
        :rows="5"
        :maxlength="capability.promptMax"
        show-word-limit
      />
    </el-form-item>
    <el-form-item>
      <el-button
        :loading="optimizing"
        :disabled="!formData.prompt"
        @click="optimize"
      >优化提示词</el-button>
    </el-form-item>
    <el-form-item
      v-if="capability.reference.max"
      label="上传参考图"
    >
      <upload-file
        v-model="uploads"
        :file-type="['jpeg', 'jpg', 'png', 'webp']"
        :limit="capability.reference.max"
        :file-size="capability.reference.maxMb || 10"
      />
    </el-form-item>
    <el-form-item
      v-if="capability.qualities"
      label="画质"
    >
      <el-select
        v-model="formData.quality"
        clearable
      >
        <el-option
          v-for="level in capability.qualities"
          :key="level"
          :value="level"
        />
      </el-select>
    </el-form-item>
    <el-form-item
      v-for="field in capability.advanced"
      :key="field.key"
      :label="field.label"
    >
      <el-input-number
        v-model="formData[field.key]"
        :min="field.min"
        :max="field.max"
        :step="field.step || 1"
      />
    </el-form-item>
    <el-form-item
      v-if="capability.negativePrompt"
      label="负面描述"
    >
      <el-input
        v-model="formData.negativePrompt"
        type="textarea"
        :rows="2"
        maxlength="1000"
      />
    </el-form-item>
    <el-form-item
      v-if="capability.reference.max"
      label="参考图"
    >
      <el-input
        v-model="references"
        type="textarea"
        placeholder="每行一个参考图地址"
      />
    </el-form-item>
    <el-form-item
      v-if="capability.tiers"
      label="尺寸档位"
    >
      <el-radio-group v-model="formData.sizeLevel">
        <el-radio
          v-for="tier in capability.tiers"
          :key="tier"
          :label="tier"
        >{{ tier }}</el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item
      v-else
      label="尺寸"
    >
      <el-select
        v-model="formData.size"
        filterable
        :allow-create="!!capability.custom"
      >
        <el-option
          v-for="size in capability.sizes"
          :key="size"
          :value="size"
        />
      </el-select>
    </el-form-item>
    <el-form-item>
      <el-button
        type="primary"
        :loading="submitting"
        @click="submit"
      >生成图片</el-button>
    </el-form-item>
  </el-form>
</template>
<script>
import { getImageModelCapability, getSizeRatio } from '../../capability'
import UploadFile from '@/components/UploadFile'
import { ImageApi } from '@/api/ai/creation/image'
export default {
  name: 'AiImageDrawForm',
  components: { UploadFile },
  props: {
    modelCode: { type: String, default: '' },
    platform: { type: String, default: '' },
    modelId: { type: [Number, String], default: undefined }
  },
  data() {
    const capability = getImageModelCapability(this.platform, this.modelCode)
    const params = {}
    for (const field of capability.advanced || []) params[field.key] = field.default
    return {
      capability,
      uploads: [],
      optimizing: false,
      references: '',
      submitting: false,
      formData: {
        prompt: '',
        negativePrompt: '',
        ...params,
        quality: capability.qualities?.[0],
        sizeLevel: capability.tiers?.[0],
        size: capability.sizes?.[0] || '1024x1024'
      }
    }
  },
  methods: {
    async optimize() {
      this.optimizing = true
      try {
        const { data } = await ImageApi.optimizePrompt(this.formData.prompt)
        if (data) this.formData.prompt = data.slice(0, this.capability.promptMax)
      } finally {
        this.optimizing = false
      }
    },
    submit() {
      if (!this.formData.prompt) {
        this.$modal.msgError('请输入画面描述')
        return
      }
      const { prompt, negativePrompt, size } = this.formData
      if (!/^[1-9]\d{0,4}x[1-9]\d{0,4}$/.test(size)) return this.$message.warning('尺寸格式示例 1024x1024')
      const [width, height] = size.split('x').map(Number)
      const urls = this.references
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
      if (urls.some((url) => !/^https?:\/\//i.test(url))) return this.$message.warning('请输入完整参考图地址')
      if (this.uploads?.length) urls.push(...(Array.isArray(this.uploads) ? this.uploads : [this.uploads]))
      const { custom, sizes, tiers } = this.capability
      if (
        !tiers &&
        !sizes?.includes(size) &&
        (!custom || [width, height].some((v) => v < custom.min || v > custom.max || v % custom.step !== 0))
      ) { return this.$message.warning('尺寸不符合当前模型要求') }
      if (urls.length > this.capability.reference.max) return this.$message.warning('参考图超出当前模型限制')
      const referenceImageUrls = urls.length ? urls : undefined
      this.submitting = true
      return ImageApi.drawImage({
        modelId: this.modelId,
        prompt,
        negativePrompt,
        quality: this.formData.quality || undefined,
        seed: this.formData.seed,
        steps: this.formData.steps,
        cfgScale: this.formData.cfgScale,
        referenceImageUrls,
        sizeLevel: this.formData.sizeLevel,
        width: this.capability.tiers ? undefined : width,
        height: this.capability.tiers ? undefined : height,
        aspectRatio: this.capability.tiers ? undefined : getSizeRatio(width, height)
      })
        .then(() => {
          this.$modal.msgSuccess('已提交生成')
          this.$emit('success')
        })
        .finally(() => {
          this.submitting = false
        })
    }
  }
}
</script>
