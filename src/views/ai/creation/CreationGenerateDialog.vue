<template>
  <el-dialog
    :title="title"
    :visible.sync="visible"
    width="620px"
    :show-close="!loading"
    :close-on-click-modal="false"
    :close-on-press-escape="!loading"
  >
    <el-form
      ref="form"
      :model="form"
      :disabled="loading"
      label-width="110px"
    >
      <el-form-item
        label="模型"
        :prop="modelField"
        :rules="required"
      >
        <el-select
          v-model="form[modelField]"
          filterable
          @change="changeVideoModel"
        >
          <el-option
            v-for="model in availableModels"
            :key="model.id"
            :label="model.name"
            :value="model.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        v-if="kind === 'ocr' || kind === 'asr'"
        label="上传文件"
        prop="fileUrl"
        :rules="required"
      >
        <upload-file
          v-model="form.fileUrl"
          :limit="1"
          :file-type="kind === 'ocr' ? ['png', 'jpg', 'jpeg'] : ['wav']"
        />
      </el-form-item>
      <template v-else-if="kind === 'speech'">
        <el-form-item
          label="朗读文本"
          prop="inputText"
          :rules="required"
        >
          <el-input
            v-model.trim="form.inputText"
            type="textarea"
            :rows="6"
            maxlength="10000"
          />
        </el-form-item>
        <el-form-item
          label="音色"
          prop="voice"
          :rules="required"
        >
          <el-input
            v-model.trim="form.voice"
            placeholder="填写模型支持的音色编号"
          />
        </el-form-item>
        <el-form-item
          label="格式"
          prop="format"
          :rules="required"
        >
          <el-input v-model.trim="form.format" />
        </el-form-item>
        <el-form-item label="语速">
          <el-input-number
            v-model="form.speed"
            :precision="2"
            :min="0.5"
            :max="2"
            :step="0.1"
          />
        </el-form-item>
      </template>
      <template v-else-if="kind === 'ppt'">
        <el-form-item label="素材来源">
          <el-radio-group v-model="form.source">
            <el-radio :label="1">粘贴大纲</el-radio>
            <el-radio :label="2">上传材料</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          v-if="form.source === 1"
          key="outline"
          label="大纲"
          prop="content"
          :rules="required"
        >
          <el-input
            v-model.trim="form.content"
            type="textarea"
            :rows="6"
          />
        </el-form-item>
        <el-form-item
          v-else
          key="file"
          label="材料"
          prop="fileUrl"
          :rules="required"
        >
          <upload-file
            v-model="form.fileUrl"
            :limit="1"
            :file-type="['docx', 'pdf', 'txt', 'md']"
          />
        </el-form-item>
        <el-form-item label="格式">
          <el-radio-group v-model="form.mode">
            <el-radio :label="1">详细演示文稿</el-radio>
            <el-radio :label="2">演示用幻灯片</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="语言">
          <el-radio-group v-model="form.language">
            <el-radio label="zh-CN">中文</el-radio>
            <el-radio label="en">英文</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          label="页数"
          prop="pageCount"
          :rules="required"
        >
          <el-input-number
            v-model="form.pageCount"
            :min="1"
            :precision="0"
          />
        </el-form-item>
        <el-form-item label="设计要求"><el-input
          v-model="form.prompt"
          type="textarea"
        /></el-form-item>
      </template>
      <template v-else-if="kind === 'video'">
        <el-form-item label="创作类型">
          <el-radio-group
            v-model="form.type"
            @change="
              form.modelId = undefined
              changeVideoModel()
            "
          >
            <el-radio :label="1">视频生成</el-radio>
            <el-radio :label="2">数字人口播</el-radio>
            <el-radio :label="3">动作模仿</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          v-if="form.type === 1"
          label="生成方式"
        >
          <el-select
            v-model="form.mode"
            @change="resetVideoParams"
          >
            <el-option
              v-for="key in videoCapability.modes"
              :key="key"
              :value="key"
              :label="modeLabels[key]"
            />
          </el-select>
        </el-form-item>
        <template v-if="form.type === 1 && form.modelId">
          <el-form-item
            v-for="field in ['duration', 'resolution', 'ratio'].filter(
              (key) => videoCapability[key + 's'].length
            )"
            :key="field"
            :label="optionLabels[field]"
          >
            <el-select
              v-model="form[field]"
              @change="checkResolution"
            >
              <el-option
                v-for="value in videoCapability[field + 's']"
                :key="value"
                :value="value"
                :label="value"
              />
            </el-select>
          </el-form-item>
          <el-form-item
            v-for="field in videoCapability.fields"
            :key="field"
            :label="optionLabels[field]"
          >
            <el-select
              v-if="field === 'size'"
              v-model="videoOptions.size"
            >
              <el-option
                v-for="size in videoCapability.sizes"
                :key="size"
                :label="size"
                :value="size"
              />
            </el-select>
            <el-select
              v-else-if="choices[field]"
              v-model="videoOptions[field]"
            >
              <el-option
                v-for="(label, key) in choices[field]"
                :key="key"
                :value="key"
                :label="label"
              />
            </el-select>
            <el-input-number
              v-else-if="field === 'seed'"
              v-model="videoOptions.seed"
              :precision="0"
            />
            <el-input
              v-else-if="field === 'negativePrompt'"
              v-model="videoOptions.negativePrompt"
              maxlength="500"
            />
            <el-switch
              v-else
              v-model="videoOptions[field]"
              @change="checkResolution"
            />
          </el-form-item>
        </template>
        <el-form-item
          v-for="role in videoRoles"
          :key="[form.modelId, form.mode, role].join('-')"
          :label="videoLabels[role]"
        >
          <upload-file
            v-model="inputs[role]"
            :limit="role === 'reference_image' ? videoCapability.maxReferenceImages : 1"
            :file-size="50"
            :file-type="
              role.includes('audio')
                ? ['mp3', 'wav']
                : role.includes('video')
                  ? ['mp4', 'mov']
                  : ['png', 'jpeg', 'jpg', 'webp']
            "
          />
        </el-form-item>
        <el-form-item
          v-if="form.type !== 3"
          label="提示词"
        >
          <el-input
            v-model.trim="form.prompt"
            type="textarea"
          />
        </el-form-item>
      </template>
      <template v-else>
        <el-form-item
          v-if="kind === 'music'"
          label="生成模式"
        >
          <el-radio-group v-model="form.generateMode">
            <el-radio :label="1">灵感</el-radio>
            <el-radio :label="2">自定义</el-radio>
          </el-radio-group>
        </el-form-item>
        <template v-if="form.generateMode === 2">
          <el-form-item
            label="歌曲名称"
            prop="title"
            :rules="required"
          >
            <el-input v-model.trim="form.title" />
          </el-form-item>
          <el-form-item
            label="音乐风格"
            prop="tags"
            :rules="required"
          >
            <el-input v-model.trim="form.tags" />
          </el-form-item>
          <el-form-item
            label="歌词"
            prop="lyric"
            :rules="required"
          >
            <el-input
              v-model.trim="form.lyric"
              type="textarea"
              :rows="6"
            />
          </el-form-item>
        </template>
        <el-form-item
          v-else
          label="提示词"
          prop="prompt"
          :rules="required"
        >
          <el-input
            v-model.trim="form.prompt"
            type="textarea"
            :rows="6"
          />
        </el-form-item>
      </template>
    </el-form>
    <span slot="footer">
      <el-button
        :disabled="loading"
        @click="visible = false"
      >取消</el-button>
      <el-button
        type="primary"
        :loading="loading"
        @click="submit"
      >生成</el-button>
    </span>
  </el-dialog>
</template>
<script>
import {
  getVideoModelCapability,
  getVideoInputRoles,
  isVideoModelOfType,
  VIDEO_MODE_LABELS,
  VIDEO_OPTION_LABELS
} from './video/capability'
import UploadFile from '@/components/UploadFile'
import { OcrApi } from '@/api/ai/creation/ocr'
import { ModelApi } from '@/api/ai/model'
const modelTypes = { ocr: 8, asr: 9, speech: 3, ppt: 2, music: 7, video: 4 }
export default {
  name: 'AiCreationGenerateDialog',
  components: { UploadFile },
  props: {
    title: { type: String, required: true },
    kind: { type: String, required: true },
    generate: { type: Function, required: true }
  },
  data() {
    return {
      visible: false,
      loading: false,
      form: {},
      models: [],
      videoOptions: {},
      modeLabels: VIDEO_MODE_LABELS,
      optionLabels: VIDEO_OPTION_LABELS,
      choices: {
        quality: { std: '标准', pro: '高品质' },
        promptExpansionMode: { disabled: '关闭', balanced: '均衡', quality: '质量' },
        shotType: { single: '单镜头', multi: '多镜头' }
      },
      inputs: {},
      videoLabels: {
        image: '人物图片',
        audio: '驱动音频',
        video: '动作视频',
        first_frame: '首帧图片',
        last_frame: '尾帧图片',
        reference_image: '参考图片',
        reference_audio: '参考音频',
        reference_video: '参考视频'
      },
      required: [{ required: true, message: '请填写必填项' }]
    }
  },
  computed: {
    videoCapability() {
      const model = this.availableModels.find((m) => m.id === this.form.modelId)
      return getVideoModelCapability(
        model?.platform,
        model?.model,
        this.form.mode,
        this.form.duration,
        this.videoOptions.generateAudio
      )
    },
    videoRoles() {
      const cap = this.videoCapability
      return getVideoInputRoles(this.form.type, this.form.mode).filter(
        (role) =>
          (role !== 'reference_audio' || cap.referenceAudio) &&
          (role !== 'reference_video' || cap.referenceVideo) &&
          (role !== 'reference_image' || cap.maxReferenceImages > 0)
      )
    },
    availableModels() {
      if (this.kind !== 'video') return this.models
      return this.models.filter((m) => isVideoModelOfType(this.form.type, m.platform, m.model))
    },
    modelField() {
      return this.kind === 'ppt' ? 'imageModelId' : 'modelId'
    }
  },
  methods: {
    changeVideoModel() {
      if (this.kind !== 'video') return
      this.inputs = { reference_image: [], reference_video: [], reference_audio: [] }
      if (!this.videoCapability.modes.includes(this.form.mode)) this.form.mode = this.videoCapability.modes[0]
      this.resetVideoParams()
    },
    resetVideoParams() {
      this.inputs = { reference_image: [], reference_video: [], reference_audio: [] }
      this.videoOptions = {}
      this.form.duration = undefined
      const cap = this.videoCapability
      this.form.duration = cap.durations[0]
      this.form.ratio = cap.ratios[0]
      this.form.resolution = this.videoCapability.resolutions[0]
      if (cap.sizes.length) this.$set(this.videoOptions, 'size', cap.sizes[0])
      if (cap.fields.includes('quality')) this.$set(this.videoOptions, 'quality', 'std')
      if (cap.fields.includes('promptExpansionMode')) {
        this.$set(this.videoOptions, 'promptExpansionMode', 'balanced')
      }
    },
    checkResolution() {
      const values = this.videoCapability.resolutions
      if (!values.includes(this.form.resolution)) this.form.resolution = values[0]
    },
    async open(template) {
      const defaults = {
        speech: { format: 'mp3', speed: 1 },
        ppt: { mode: 1, source: 1, language: 'zh-CN', pageCount: 10 },
        video: {
          type: 1,
          prompt: '',
          mode: 'text',
          resolution: undefined,
          ratio: undefined,
          duration: undefined
        },
        music: { generateMode: 1 }
      }
      this.videoOptions = {}
      this.inputs = { reference_image: [], reference_video: [], reference_audio: [] }
      this.form = { [this.modelField]: undefined, ...defaults[this.kind] }
      this.visible = true
      this.$nextTick(() => this.$refs.form.clearValidate())
      this.models = []
      const { data } = await (this.kind === 'ocr'
        ? OcrApi.getOcrModelList()
        : ModelApi.getModelSimpleList(modelTypes[this.kind]))
      this.models = data || []
      if (this.kind === 'video' && template?.modelId) {
        this.form.type = template.type || 1
        this.form.prompt = template.prompt
        this.form.mode = template.mode || 'text'
        this.form.modelId = this.availableModels.find((m) => String(m.id) === String(template.modelId))?.id
        this.changeVideoModel()
        for (const key of this.videoCapability.fields) {
          if (template.options?.[key] != null) this.$set(this.videoOptions, key, template.options[key])
        }
        for (const key of ['duration', 'resolution', 'ratio']) {
          if (this.videoCapability[key + 's'].includes(template[key])) this.form[key] = template[key]
        }
        this.checkResolution()
      }
    },
    async submit() {
      if (this.loading || !(await this.$refs.form.validate().catch(() => false))) return
      const data = { ...this.form }
      if (this.kind === 'video') {
        if (data.type !== 1) delete data.mode
        if (data.type === 3) delete data.prompt
        if (data.type === 1) {
          data.options = {}
          for (const key of this.videoCapability.fields) {
            const value = this.videoOptions[key]
            if (value != null && value !== '') data.options[key] = value
          }
        }
        if (data.type === 1 && this.videoCapability.promptRequired && !data.prompt) {
          return this.$message.warning('请输入提示词')
        }
        data.inputUrls = {}
        for (const role of this.videoRoles) {
          const urls = this.inputs[role]
          if (urls?.length) data.inputUrls[role] = Array.isArray(urls) ? urls : [urls]
          else if (data.mode !== 'reference') return this.$message.warning('请上传' + this.videoLabels[role])
        }
        if (data.mode === 'reference' && !Object.keys(data.inputUrls).length) {
          return this.$message.warning('请上传参考素材')
        }
      }
      if (this.kind === 'ppt') delete data[data.source === 1 ? 'fileUrl' : 'content']
      if (this.kind === 'music') {
        if (data.generateMode === 2) delete data.prompt
        else {
          delete data.title
          delete data.lyric
          delete data.tags
        }
      }
      this.loading = true
      try {
        await this.generate(data)
        this.visible = false
      } catch {
        /* 由请求拦截器提示，保留表单。 */
      } finally {
        this.loading = false
      }
    }
  }
}
</script>
