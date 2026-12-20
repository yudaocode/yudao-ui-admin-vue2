<template>
  <div class="step">
    <el-form label-width="110px">
      <el-form-item label="分段方式">
        <el-select
          :value="model.chunkStrategy"
          @input="$emit('update', { chunkStrategy: $event })"
        >
          <el-option
            label="自动分段"
            :value="1"
          />
          <el-option
            label="按分隔符"
            :value="2"
          />
          <el-option
            label="正则表达式"
            :value="3"
          />
          <el-option
            label="智能分段"
            :value="4"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="Token 上限">
        <el-input-number
          :value="model.chunkMaxTokens"
          :min="1"
          :max="100000"
          @input="$emit('update', { chunkMaxTokens: $event })"
        />
      </el-form-item>
      <el-form-item label="重叠 Token">
        <el-input-number
          :min="0"
          :value="model.chunkOverlapTokens"
          @change="$emit('update', { chunkOverlapTokens: $event })"
        />
      </el-form-item>
      <el-form-item
        v-if="model.chunkStrategy === 2"
        label="分隔符"
      >
        <el-input
          :value="model.delimiter"
          @input="$emit('update', { delimiter: $event })"
        />
      </el-form-item>
      <el-form-item
        v-if="model.chunkStrategy === 3"
        label="正则表达式"
      >
        <el-input
          :value="model.chunkRegex"
          @input="$emit('update', { chunkRegex: $event })"
        />
      </el-form-item>
      <el-form-item
        v-if="model.chunkStrategy === 4"
        label="对话模型"
      >
        <model-select
          :type="1"
          :value="model.chunkModelId"
          @input="$emit('update', { chunkModelId: $event })"
        />
      </el-form-item>
    </el-form>
    <div class="actions">
      <el-button
        v-if="!model.id"
        @click="$emit('prev')"
      >上一步</el-button>
      <el-button
        type="primary"
        @click="$emit('next')"
      >{{ model.id ? '保存规则' : '提交导入' }}</el-button>
    </div>
  </div>
</template>
<script>
import ModelSelect from '@/views/ai/model/components/ModelSelect.vue'
export default {
  name: 'AiKnowledgeSplitStep',
  components: { ModelSelect },
  props: { model: { type: Object, required: true }}
}
</script>
