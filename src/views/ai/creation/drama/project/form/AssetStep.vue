<template>
  <div
    v-loading="busy"
    class="app-container"
  >
    <div class="asset-toolbar">
      <el-button
        :loading="analyzing"
        @click="analyze"
      >分析角色、场景、道具</el-button>
      <span>绘画模型</span>
      <el-select
        v-model="imageModelId"
        placeholder="请选择绘画模型"
        filterable
      >
        <el-option
          v-for="item in imageModels"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </el-select>
      <el-button
        type="primary"
        plain
        :disabled="!imageModelId"
        @click="generateMissing"
      >
        一键补齐图片
      </el-button>
      <el-button
        type="primary"
        @click="$emit('next', 4)"
      >下一步：分镜与成片 →</el-button>
    </div>
    <el-tabs v-model="activeTab">
      <el-tab-pane
        :label="'角色（' + detail.characters.length + '）'"
        name="character"
      >
        <el-button @click="$refs.characterDrawer.open()">新增角色</el-button>
        <el-card
          v-for="item in detail.characters"
          :key="item.id"
          shadow="never"
          class="asset-card"
        >
          <b>{{ item.name }}</b>
          <el-button
            type="text"
            @click="$refs.characterDrawer.open(item.id)"
          >详情</el-button>
          <el-button
            type="text"
            class="danger"
            @click="deleteCharacter(item.id)"
          >删除</el-button>
          <p>{{ item.description || '暂无设定' }}</p>
          <div
            v-for="appearance in item.appearances"
            :key="appearance.id"
          >
            {{ appearance.name }}
            <AssetImage
              :url="appearance.imageUrls && appearance.imageUrls[appearance.selectedIndex]"
              :status="appearance.status"
            />
            <el-button
              type="text"
              :disabled="!imageModelId || isDramaRunning(appearance.status)"
              @click="imageAction(appearance, 'Appearance')"
            >
              出图
            </el-button>
            <el-button
              v-if="appearance.previousImageUrls"
              type="text"
              :disabled="isDramaRunning(appearance.status)"
              @click="imageAction(appearance, 'Appearance', true)"
            >
              撤销出图
            </el-button>
          </div>
        </el-card>
      </el-tab-pane>
      <el-tab-pane
        :label="'场景（' + detail.locations.length + '）'"
        name="location"
      >
        <el-button @click="$refs.locationForm.open()">新增场景</el-button>
        <el-card
          v-for="item in detail.locations"
          :key="item.id"
          shadow="never"
          class="asset-card"
        >
          <b>{{ item.name }}</b>
          <el-button
            type="text"
            @click="$refs.locationForm.open(item)"
          >编辑</el-button>
          <el-button
            type="text"
            class="danger"
            @click="deleteLocation(item.id)"
          >删除</el-button>
          <div>
            <AssetImage
              :url="item.imageUrls && item.imageUrls[item.selectedIndex]"
              :status="item.status"
            />
            <el-button
              type="text"
              :disabled="!imageModelId || isDramaRunning(item.status)"
              @click="imageAction(item, 'Location')"
            >
              出图
            </el-button>
            <el-button
              v-if="item.previousImageUrls"
              type="text"
              :disabled="isDramaRunning(item.status)"
              @click="imageAction(item, 'Location', true)"
            >
              撤销出图
            </el-button>
          </div>
        </el-card>
      </el-tab-pane>
      <el-tab-pane
        :label="'道具（' + propList.length + '）'"
        name="prop"
      >
        <el-button @click="$refs.propForm.open()">新增道具</el-button>
        <el-card
          v-for="item in propList"
          :key="item.id"
          shadow="never"
          class="asset-card"
        >
          <b>{{ item.title }}</b>
          <el-button
            type="text"
            @click="$refs.propForm.open(item)"
          >编辑</el-button>
          <el-button
            type="text"
            class="danger"
            @click="deleteProp(item.id)"
          >删除</el-button>
          <div>
            <AssetImage
              :url="item.imageUrl"
              :status="item.status"
            />
            <el-button
              type="text"
              :disabled="!imageModelId || isDramaRunning(item.status)"
              @click="imageAction(item, 'VisualAsset')"
            >
              出图
            </el-button>
            <el-button
              v-if="item.referenceImages && item.referenceImages.previousImageUrl"
              type="text"
              :disabled="isDramaRunning(item.status)"
              @click="imageAction(item, 'VisualAsset', true)"
            >
              撤销出图
            </el-button>
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>
    <CharacterDrawer
      ref="characterDrawer"
      :project-id="detail.project.id"
      :characters="detail.characters"
      @refresh="$emit('refresh')"
    />
    <LocationForm
      ref="locationForm"
      :project-id="detail.project.id"
      :locations="detail.locations"
      @success="$emit('refresh')"
    />
    <PropForm
      ref="propForm"
      :project-id="detail.project.id"
      :scene-nos="sceneNos"
      @success="$emit('refresh')"
    />
  </div>
</template>
<script>
import AssetImage from '../../components/AssetImage.vue'
import { isDramaRunning } from '../status'
import { analyzeAssetList } from '@/api/ai/creation/drama/script'
import { DramaAssetApi } from '@/api/ai/creation/drama/asset'
import { ModelApi } from '@/api/ai/model'
import LocationForm from './LocationForm'
import PropForm from './PropForm'
import CharacterDrawer from './CharacterDrawer'
export default {
  name: 'AiDramaAssetStep',
  components: { AssetImage, LocationForm, PropForm, CharacterDrawer },
  props: { detail: { type: Object, required: true }},
  data() {
    return { busy: false, analyzing: false, activeTab: 'character', imageModelId: undefined, imageModels: [] }
  },
  computed: {
    propList() {
      return (this.detail.visualAssets || []).filter((item) => item.kind === 1 && !item.parentId)
    },
    sceneNos() {
      return (this.detail.storyboards || []).map((item) => item.sceneNo).filter(Boolean)
    }
  },
  created() {
    ModelApi.getModelSimpleList(2).then((res) => {
      this.imageModels = (res.data || []).filter((item) => item.platform !== 'MIDJOURNEY')
      this.imageModelId = this.imageModels[0] && this.imageModels[0].id
    })
  },
  methods: {
    isDramaRunning,
    async imageAction(item, kind, undo = false) {
      if (this.busy || isDramaRunning(item.status)) return
      this.busy = true
      try {
        if (undo) {
          await DramaAssetApi['undo' + kind + 'Image'](item.id)
        } else {
          await DramaAssetApi['generate' + kind + 'Image'](item.id, this.imageModelId)
        }
        this.$message.success(undo ? '已撤销' : '已提交出图任务')
      } finally {
        this.busy = false
        this.$emit('refresh')
      }
    },
    async analyze() {
      this.analyzing = true
      try {
        await analyzeAssetList({ projectId: this.detail.project.id })
        this.$emit('refresh')
      } finally {
        this.analyzing = false
      }
    },
    generateMissing() {
      return DramaAssetApi.generateMissingImages(this.detail.project.id, this.imageModelId).then(() => {
        this.$message.success('已提交补图')
        this.$emit('refresh')
      })
    },
    deleteCharacter(id) {
      return this.$modal
        .confirm('确认删除该角色吗？')
        .then(() => DramaAssetApi.deleteCharacter(id))
        .then(() => {
          this.$message.success('删除成功')
          this.$emit('refresh')
        })
        .catch(() => {})
    },
    deleteLocation(id) {
      return this.$modal
        .confirm('确认删除该场景吗？')
        .then(() => DramaAssetApi.deleteLocation(id))
        .then(() => {
          this.$message.success('删除成功')
          this.$emit('refresh')
        })
        .catch(() => {})
    },
    deleteProp(id) {
      return this.$modal
        .confirm('确认删除该道具吗？')
        .then(() => DramaAssetApi.deleteVisualAsset(id))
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
.asset-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
.asset-toolbar .el-select {
  width: 240px;
}
.asset-card {
  display: inline-block;
  width: 31%;
  margin: 12px 1%;
  vertical-align: top;
}
.asset-card .el-button {
  margin-left: 8px;
}
.danger {
  color: #f56c6c;
}
</style>
