<template>
  <div class="aj-stat-card">
    <div class="aj-stat-card__label">{{ options.label }}</div>
    <div class="aj-stat-card__value">{{ displayValue }}</div>
    <div
      v-if="options.trend != null"
      class="aj-stat-card__trend"
      :class="trendClass"
    >
      {{ trendText }}
    </div>
  </div>
</template>

<script>
export default {
  name: 'AjStatCard',
  props: {
    options: { type: Object, default: () => ({}) }
  },
  computed: {
    displayValue() {
      return this.options.value === null || this.options.value === undefined ? '-' : this.options.value
    },
    trendText() {
      const value = Number(this.options.trend)
      if (!Number.isFinite(value)) return this.options.trend
      return `${value > 0 ? '+' : ''}${value}%`
    },
    trendClass() {
      return Number(this.options.trend) >= 0 ? 'is-up' : 'is-down'
    }
  }
}
</script>

<style scoped>
.aj-stat-card {
  padding: 16px;
  background: #fff;
  border-radius: 4px;
}
.aj-stat-card__label {
  color: #909399;
  font-size: 13px;
}
.aj-stat-card__value {
  margin-top: 8px;
  color: #303133;
  font-size: 28px;
  font-weight: 600;
}
.aj-stat-card__trend {
  margin-top: 6px;
  font-size: 12px;
}
.aj-stat-card__trend.is-up {
  color: #67c23a;
}
.aj-stat-card__trend.is-down {
  color: #f56c6c;
}
</style>
