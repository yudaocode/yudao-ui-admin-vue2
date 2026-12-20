<template>
  <el-form label-width="80px">
    <el-form-item label="模式">
      <el-radio-group
        v-model="mode"
        size="small"
      >
        <el-radio-button label="imagine">文生图</el-radio-button>
        <el-radio-button label="image">图生图</el-radio-button>
        <el-radio-button label="reference">一致性</el-radio-button>
        <el-radio-button label="blend">融图</el-radio-button>
        <el-radio-button label="face">换脸</el-radio-button>
      </el-radio-group>
    </el-form-item>
    <template v-if="['imagine', 'image', 'reference'].includes(mode)">
      <el-form-item label="提示词"><el-input
        v-model.trim="prompt"
        type="textarea"
        :rows="4"
      /></el-form-item>
      <el-form-item
        v-if="mode === 'image'"
        label="参考图"
      >
        <upload-file
          v-model="references"
          :limit="5"
          :file-type="['png', 'jpg', 'jpeg', 'webp']"
        />
      </el-form-item>
      <template v-if="mode === 'reference'">
        <el-form-item
          v-if="supportsCharacter"
          label="角色参考"
        >
          <upload-file
            v-model="character"
            :limit="1"
            :file-type="['png', 'jpg', 'jpeg']"
          />
        </el-form-item>
        <el-form-item label="风格参考">
          <upload-file
            v-model="styleUrl"
            :limit="1"
            :file-type="['png', 'jpg', 'jpeg']"
          />
        </el-form-item>
      </template>
      <el-form-item label="负面词"><el-input v-model.trim="negativePrompt" /></el-form-item>
      <el-form-item label="高级参数">
        <el-checkbox v-model="tile">平铺</el-checkbox>
        <el-checkbox
          v-if="cap.raw"
          v-model="raw"
        >RAW</el-checkbox>
        <el-checkbox
          v-if="cap.hd"
          v-model="hd"
        >HD</el-checkbox>
      </el-form-item>
      <el-form-item
        v-if="cap.quality.length"
        label="画质"
      >
        <el-select
          v-model="quality"
          clearable
        >
          <el-option
            v-for="q in cap.quality"
            :key="q"
            :value="q"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="风格化"><el-input-number
        v-model="stylize"
        :min="0"
        :max="1000"
      /></el-form-item>
      <el-form-item label="创意度"><el-input-number
        v-model="chaos"
        :min="0"
        :max="100"
      /></el-form-item>
      <el-form-item label="种子">
        <el-input-number
          v-model="seed"
          :min="-1"
          :max="4294967295"
          :precision="0"
        />
      </el-form-item>
      <el-form-item
        v-if="mode === 'image' && cap.iw"
        label="图片权重"
      >
        <el-input-number
          v-model="imageWeight"
          :step="0.1"
          :min="0"
          :max="cap.iw"
        />
      </el-form-item>
      <el-form-item
        v-if="mode === 'reference' && supportsCharacter && character"
        label="角色权重"
      >
        <el-input-number
          v-model="characterWeight"
          :min="0"
          :max="100"
        />
      </el-form-item>
      <template v-if="mode === 'reference' && styleUrl">
        <el-form-item label="风格权重">
          <el-input-number
            v-model="styleWeight"
            :min="0"
            :max="1000"
          />
        </el-form-item>
        <el-form-item
          v-if="cap.sv"
          label="风格版本"
        >
          <el-select
            v-model="styleVersion"
            clearable
          >
            <el-option
              v-for="n in cap.sv"
              :key="n"
              :value="n"
            />
          </el-select>
        </el-form-item>
      </template>
      <el-form-item label="版本">
        <el-select v-model="version"><el-option
          v-for="v in versions"
          :key="v"
          :value="v"
        /></el-select>
      </el-form-item>
      <el-form-item label="比例">
        <el-select v-model="aspectRatio">
          <el-option
            v-for="r in ['1:1', '1:2', '2:1', '2:3', '3:2', '3:4', '4:3', '16:9', '9:16']"
            :key="r"
            :value="r"
          />
        </el-select>
      </el-form-item>
    </template>
    <template v-else-if="mode === 'blend'">
      <el-form-item label="图片地址">
        <el-input
          v-model="images"
          type="textarea"
          :rows="5"
          placeholder="每行一个图片地址，2 到 5 张"
        />
      </el-form-item>
      <el-form-item label="融图尺寸">
        <el-select v-model="dimensions">
          <el-option
            v-for="d in ['SQUARE', 'PORTRAIT', 'LANDSCAPE']"
            :key="d"
            :value="d"
          />
        </el-select>
      </el-form-item>
    </template>
    <template v-else>
      <el-form-item label="来源脸"><el-input
        v-model.trim="sourceUrl"
        placeholder="图片地址"
      /></el-form-item>
      <el-form-item label="目标图"><el-input
        v-model.trim="targetUrl"
        placeholder="图片地址"
      /></el-form-item>
    </template>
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
import UploadFile from '@/components/UploadFile'
import { ImageApi } from '@/api/ai/creation/image'
export default {
  name: 'AiImageMidjourneyForm',
  components: { UploadFile },
  props: { platform: { type: String, default: '' }, modelId: { type: [String, Number], required: true }},
  data() {
    return {
      references: [],
      character: '',
      styleUrl: '',
      mode: 'imagine',
      submitting: false,
      prompt: '',
      version: '--v 7',
      quality: undefined,
      stylize: undefined,
      chaos: undefined,
      negativePrompt: '',
      seed: -1,
      tile: false,
      raw: false,
      hd: false,
      imageWeight: 1,
      characterWeight: 100,
      styleWeight: 100,
      styleVersion: undefined,
      versions: ['--v 8.2', '--v 8.1', '--v 7', '--v 6.1', '--niji 7', '--niji 6'],
      aspectRatio: '1:1',
      images: '',
      dimensions: 'SQUARE',
      sourceUrl: '',
      targetUrl: ''
    }
  },
  computed: {
    cap() {
      return {
        '--v 8.2': { quality: [], raw: true, hd: true },
        '--v 8.1': { quality: [], raw: true, hd: true, iw: 3 },
        '--v 7': { quality: [1, 2, 4], raw: true, iw: 3, sv: [1, 2, 3, 4, 5, 6] },
        '--v 6.1': { quality: [0.5, 1, 2], raw: true, sv: [1, 2, 3, 4] },
        '--niji 7': { quality: [], iw: 2, sv: [4] },
        '--niji 6': { quality: [] }
      }[this.version]
    },
    supportsCharacter() {
      return ['--v 6.1', '--niji 6'].includes(this.version)
    }
  },
  watch: {
    version() {
      this.quality = undefined
      this.styleVersion = undefined
      this.imageWeight = 1
      this.raw = false
      this.hd = false
    }
  },
  methods: {
    async submit() {
      const { modelId, sourceUrl, targetUrl, dimensions, prompt, version, aspectRatio } = this
      this.submitting = true
      try {
        if (this.mode === 'blend') {
          const imageUrls = this.images
            .split('\n')
            .map((url) => url.trim())
            .filter(Boolean)
          if (imageUrls.length < 2 || imageUrls.length > 5) {
            return this.$message.warning('请选择 2 到 5 张图片')
          }
          await ImageApi.midjourneyBlend({ modelId, imageUrls, dimensions })
        } else if (this.mode === 'face') {
          if (!sourceUrl || !targetUrl) return this.$message.warning('请填写来源脸和目标图地址')
          await ImageApi.midjourneySwapFace({ modelId, sourceUrl, targetUrl })
        } else {
          if (!prompt) return this.$message.warning('请输入提示词')
          const data = {
            modelId,
            prompt,
            mode: this.mode === 'image' ? 21 : this.mode === 'reference' ? 24 : 20,
            version,
            aspectRatio,
            negativePrompt: this.negativePrompt || undefined,
            quality: this.cap.quality.includes(this.quality) ? this.quality : undefined,
            seed: this.seed ?? -1,
            stylize: this.stylize,
            chaos: this.chaos,
            tile: this.tile,
            raw: !!this.cap.raw && this.raw,
            hd: !!this.cap.hd && this.hd
          }
          if (this.mode === 'image') {
            if (!this.references.length) return this.$message.warning('请上传参考图')
            data.referenceImageUrls = this.references
            if (this.cap.iw) data.imageWeight = this.imageWeight
          }
          if (this.mode === 'reference') {
            if (this.supportsCharacter && this.character) data.crefUrl = this.character
            if (this.styleUrl) data.srefUrl = this.styleUrl
            if (data.crefUrl) data.characterWeight = this.characterWeight
            if (data.srefUrl) {
              data.styleWeight = this.styleWeight
              if (this.cap.sv?.includes(this.styleVersion)) data.styleVersion = this.styleVersion
            }
            if (!data.crefUrl && !data.srefUrl) return this.$message.warning('请上传角色或风格参考图')
          }
          await ImageApi.midjourneyImagine(data)
        }
        this.$message.success('已提交生成')
        this.$emit('success')
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>
