<template>
  <el-drawer
    :title="characterId ? '角色：' + ((character && character.name) || '') : '新增角色'"
    :visible.sync="visible"
    size="640px"
    @close="pauseMedia"
  >
    <el-form
      ref="form"
      :model="formData"
      :rules="rules"
      label-width="90px"
    >
      <el-row :gutter="12">
        <el-col :span="12">
          <el-form-item
            label="角色名称"
            prop="name"
          >
            <el-input
              v-model="formData.name"
              maxlength="64"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="别名"><el-input
            v-model="formData.aliases"
            maxlength="255"
          /></el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="角色等级">
            <el-select
              v-model="formData.roleLevel"
              clearable
            >
              <el-option
                v-for="opt in getDictDatas('ai_drama_character_role_level')"
                :key="opt.value"
                :label="opt.label"
                :value="opt.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="性别">
            <el-select
              v-model="formData.sex"
              clearable
              style="width: 100%"
            >
              <el-option
                label="男"
                :value="1"
              />
              <el-option
                label="女"
                :value="2"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="年龄段">
        <el-input
          v-model="formData.ageRange"
          placeholder="例如：25-30 岁"
        />
      </el-form-item>
      <el-form-item label="性格标签">
        <el-select
          v-model="formData.personalityTags"
          multiple
          filterable
          allow-create
          default-first-option
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="角色设定">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          maxlength="2000"
        />
      </el-form-item>
      <el-form-item label="出图提示词">
        <el-input
          v-model="formData.prompt"
          type="textarea"
          :rows="3"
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
      <el-form-item label="声音描述">
        <el-input
          v-model="formData.voiceDescription"
          maxlength="500"
        />
      </el-form-item>
      <el-form-item label="样音文本"><el-input
        v-model="formData.sampleText"
        maxlength="500"
      /></el-form-item>
      <el-form-item><el-button
        type="primary"
        :loading="saving"
        @click="save"
      >保存</el-button></el-form-item>
    </el-form>
    <template v-if="character">
      <el-divider content-position="left">样音</el-divider>
      <div
        v-for="audio in character.audios || []"
        :key="audio.id"
        class="audio-row"
      >
        <audio
          :src="audio.fileUrl"
          controls
        />
        <el-tag
          v-if="audio.id === character.sampleAudioId"
          type="success"
        >已选用</el-tag>
        <el-button
          v-else
          type="text"
          @click="selectAudio(audio.id)"
        >选用</el-button>
        <el-button
          type="text"
          class="danger"
          @click="deleteAudio(audio.id)"
        >删除</el-button>
      </div>
      <UploadFile
        v-model="uploadAudioUrl"
        :file-type="['mp3', 'wav', 'm4a']"
        :file-size="20"
        :limit="1"
      />
      <el-button
        :disabled="!uploadAudioUrl"
        @click="uploadAudio"
      >保存上传的样音</el-button>
    </template>
  </el-drawer>
</template>
<script>
import { DramaAssetApi } from '@/api/ai/creation/drama/asset'
export default {
  name: 'AiDramaCharacterDrawer',
  props: {
    projectId: { type: [Number, String], required: true },
    characters: { type: Array, default: () => [] }
  },
  data() {
    return {
      visible: false,
      saving: false,
      characterId: undefined,
      formData: {},
      uploadAudioUrl: '',
      rules: { name: [{ required: true, message: '角色名称不能为空', trigger: 'blur' }] }
    }
  },
  computed: {
    character() {
      return this.characters.find((item) => item.id === this.characterId)
    }
  },
  beforeDestroy() {
    this.pauseMedia()
  },
  deactivated() {
    this.pauseMedia()
  },
  methods: {
    pauseMedia() {
      this.$el?.querySelectorAll?.('audio,video').forEach((media) => media.pause())
    },
    open(id) {
      this.characterId = id
      const item = this.characters.find((character) => character.id === id)
      this.formData = Object.assign(
        {
          name: '',
          aliases: '',
          roleLevel: '',
          sex: undefined,
          ageRange: '',
          personalityTags: [],
          description: '',
          prompt: '',
          referenceImageUrl: '',
          voiceDescription: '',
          sampleText: ''
        },
        item || {}
      )
      this.formData.personalityTags = (this.formData.personalityTags || []).slice()
      this.uploadAudioUrl = ''
      this.visible = true
      this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate())
    },
    save() {
      this.$refs.form.validate((valid) => {
        if (!valid) return
        this.saving = true
        const data = Object.assign({}, this.formData, { id: this.characterId, projectId: this.projectId })
        const action = this.characterId
          ? DramaAssetApi.updateCharacter(data)
          : DramaAssetApi.createCharacter(data)
        action
          .then(({ data: id }) => {
            if (!this.characterId && id) this.characterId = id
            this.$message.success('保存成功')
            this.$emit('refresh')
          })
          .finally(() => {
            this.saving = false
          })
      })
    },
    uploadAudio() {
      return DramaAssetApi.createAudio({
        projectId: this.projectId,
        characterId: this.characterId,
        type: 1,
        fileUrl: this.uploadAudioUrl
      }).then(() => {
        this.uploadAudioUrl = ''
        this.$message.success('保存成功')
        this.$emit('refresh')
      })
    },
    selectAudio(id) {
      return DramaAssetApi.selectAudio(id).then(() => this.$emit('refresh'))
    },
    deleteAudio(id) {
      return this.$modal
        .confirm('确认删除该样音吗？')
        .then(() => DramaAssetApi.deleteAudio(id))
        .then(() => {
          this.$message.success('删除成功')
          this.$emit('refresh')
        })
        .catch(() => {})
    }
  }
}
</script>
<style scoped>
.audio-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.audio-row audio {
  flex: 1;
  height: 32px;
}
.danger {
  color: #f56c6c;
}
</style>
