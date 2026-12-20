<template>
  <div class="director-timeline">
    <div class="director-toolbar">
      <el-button
        size="mini"
        @click="$emit('seek', 0)"
      >首页</el-button>
      <el-button
        size="mini"
        type="primary"
        @click="$emit('play')"
      >{{ playing ? '暂停' : '播放' }}</el-button>
      <el-button
        size="mini"
        @click="$emit('seek', end)"
      >末帧</el-button>
      <span class="director-time">{{ (frame / fps).toFixed(2) }} / {{ duration.toFixed(2) }} 秒</span>
      <el-input-number
        v-model="frameInput"
        size="mini"
        :min="0"
        :precision="0"
        :max="end"
        :controls="false"
        @change="$emit('seek', frameInput || 0)"
      />
      <span class="director-unit">帧</span>
      <el-button
        size="mini"
        :disabled="!selected"
        @click="$emit('add-key')"
      >添加关键帧</el-button>
    </div>
    <div
      v-if="markers.length"
      class="director-markers"
    >
      <el-tag
        v-for="marker in markers"
        :key="marker.frame + '-' + marker.label"
        size="mini"
        @click="$emit('seek', marker.frame)"
      >
        {{ (marker.frame / fps).toFixed(2) }}s · {{ marker.label }}
      </el-tag>
    </div>
    <el-slider
      :value="frame"
      :min="0"
      :max="end"
      :show-tooltip="false"
      @input="seekSlider"
    />
    <div
      v-for="track in tracks"
      :key="track.id"
      class="director-track"
      :class="{ 'is-selected': track.id === selected }"
    >
      <span
        class="director-track__name"
        @click="$emit('select', track.id)"
      >{{ track.name }}</span>
      <div
        class="director-track__line"
        @click="seekTrack"
      >
        <div
          class="director-track__playhead"
          :style="{ left: percent(frame) }"
        />
        <span
          v-for="key in track.keys"
          :key="key.frame"
          class="director-track__key"
          :style="{ left: percent(key.frame) }"
          @click.stop="$emit('seek', key.frame)"
        />
      </div>
    </div>
  </div>
</template>
<script>
export default {
  name: 'AiDramaDirectorTimeline',
  props: {
    document: { type: Object, default: () => ({ duration: 8, fps: 24, objects: [], camera: { keys: [] }}) },
    frame: { type: Number, default: 0 },
    selected: { type: String, default: '' },
    playing: { type: Boolean, default: false }
  },
  data() {
    return { frameInput: this.frame }
  },
  computed: {
    fps() {
      return this.document.fps || 24
    },
    duration() {
      return this.document.duration || 0
    },
    end() {
      return Math.max(1, Math.round(this.duration * this.fps) - 1)
    },
    markers() {
      return this.document.markers || []
    },
    tracks() {
      return [
        {
          id: 'camera',
          name: '摄影机 · 运镜',
          keys: (this.document.camera && this.document.camera.keys) || []
        }
      ].concat(
        (this.document.objects || []).map((item) => ({ id: item.id, name: item.name, keys: item.keys || [] }))
      )
    }
  },
  watch: {
    frame(value) {
      this.frameInput = value
    }
  },
  methods: {
    percent(value) {
      return `${Math.max(0, Math.min(100, (value / this.end) * 100))}%`
    },
    /** Element UI 在外部更新滑块值时也会触发 input */
    seekSlider(value) {
      if (value !== this.frame) {
        this.$emit('seek', value)
      }
    },
    seekTrack(event) {
      const rect = event.currentTarget.getBoundingClientRect()
      this.$emit('seek', Math.round(((event.clientX - rect.left) / rect.width) * this.end))
    }
  }
}
</script>
<style scoped>
.director-timeline {
  display: flex;
  height: 100%;
  padding: 10px 16px;
  background: #fff;
  flex-direction: column;
}
.director-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.director-time,
.director-unit {
  color: #909399;
  font-size: 12px;
}
.director-markers {
  display: flex;
  gap: 4px;
  margin: 8px 0;
}
.director-track {
  display: flex;
  height: 28px;
  border-top: 1px solid #ebeef5;
  align-items: center;
}
.director-track__name {
  width: 140px;
  overflow: hidden;
  cursor: pointer;
  flex-shrink: 0;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.director-track__line {
  position: relative;
  height: 22px;
  cursor: crosshair;
  border-left: 1px solid #ebeef5;
  flex: 1;
}
.director-track__playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: #409eff;
}
.director-track__key {
  position: absolute;
  top: 7px;
  width: 8px;
  height: 8px;
  cursor: pointer;
  background: #409eff;
  transform: translateX(-50%) rotate(45deg);
}
.is-selected .director-track__name {
  color: #409eff;
}
</style>
