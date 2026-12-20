/** 分镜只支持视频生成模型，数字人和动作模仿使用独立接口 */
export function isDramaVideoModel({ platform, model }) {
  return platform !== 'BYTEDANCE' || !/realman|omni|dream_?actor/i.test(model)
}

/** 分辨率的大小写、可选范围及默认值由各平台的视频模型决定 */
export function getDramaResolutions({ platform, model: name = '' } = {}) {
  if (!name) return []
  if (platform === 'BYTEDANCE' && !name.startsWith('jimeng_')) {
    return name.includes('seedance-2-0') && /fast|mini/.test(name)
      ? ['720p', '480p']
      : ['720p', '480p', '1080p']
  }
  if (platform === 'KLING' && !/^kling-v\d/.test(name)) return ['720p', '1080p']
  if (platform === 'MINIMAX') {
    if (name.startsWith('MiniMax-H3')) return name === 'MiniMax-H3' ? ['768P', '2K'] : ['768P', '480P']
    if (name.startsWith('S2V')) return []
    if (/^[TI]2V-01/.test(name)) return ['720P']
    return ['768P', '1080P']
  }
  if (platform === 'ALIBABA') {
    if (name.startsWith('happyhorse')) return ['720P', '480P', '1080P']
    if (/^wan2\.7-[ti]2v/.test(name)) return ['720P', '1080P']
    return (
      {
        'wan2.6-i2v-flash': ['1080P', '720P'],
        'wan2.6-i2v': ['1080P', '720P'],
        'wan2.5-i2v-preview': ['1080P', '480P', '720P'],
        'wan2.2-i2v-flash': ['720P', '480P', '1080P'],
        'wan2.2-i2v-plus': ['1080P', '480P'],
        'wanx2.1-i2v-turbo': ['720P', '480P'],
        'wanx2.1-i2v-plus': ['720P']
      }[name] || []
    )
  }
  if (platform === 'GEMINI' && name.startsWith('veo-')) { return name === 'veo-3.1-generate-001' ? ['720p', '1080p', '4k'] : ['720p', '1080p'] }
  return []
}
