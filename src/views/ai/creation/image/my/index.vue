<template>
  <div class="app-container studio">
    <section>
      <el-select
        v-model="modelId"
        filterable
        placeholder="请选择绘图模型"
        style="width: 100%; margin-bottom: 16px"
      >
        <el-option
          v-for="item in models"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </el-select>
      <component
        :is="model.platform === 'MIDJOURNEY' ? 'ImageMidjourneyForm' : 'ImageDrawForm'"
        v-if="model"
        :key="model.id"
        :model-id="model.id"
        :platform="model.platform"
        :model-code="model.model"
        @success="$refs.works.search()"
      />
    </section>
    <ImageWorks ref="works" />
  </div>
</template>
<script>
import { isImagePlatform, getImageModelCapability } from '../capability'
import { ModelApi } from '@/api/ai/model'
import { AiModelTypeEnum } from '@/views/ai/utils/constants'
import ImageWorks from './components/ImageWorks.vue'
import ImageDrawForm from './components/ImageDrawForm.vue'
import ImageMidjourneyForm from './components/ImageMidjourneyForm.vue'
export default {
  name: 'AiImageStudio',
  components: { ImageWorks, ImageDrawForm, ImageMidjourneyForm },
  data() {
    return { models: [], modelId: undefined }
  },
  computed: {
    model() {
      return this.models.find((item) => item.id === this.modelId)
    }
  },
  async created() {
    const { data } = await ModelApi.getModelSimpleList(AiModelTypeEnum.IMAGE)
    this.models = (data || []).filter(
      (m) =>
        isImagePlatform(m.platform) &&
        (m.platform === 'MIDJOURNEY' || getImageModelCapability(m.platform, m.model))
    )
    if (this.models.length) this.modelId = this.models[0].id
  }
}
</script>
<style scoped>
.studio {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 24px;
}
@media (max-width: 960px) {
  .studio {
    grid-template-columns: 1fr;
  }
}
</style>
