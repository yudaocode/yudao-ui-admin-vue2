/** 短剧生成状态：待处理、生成中、转存中 */
export function isDramaRunning(status) {
  return [10, 20, 30].includes(status)
}

export function hasDramaRunning(detail) {
  return (
    detail &&
    (isDramaRunning(detail.project.composeStatus) ||
      detail.characters.some((character) =>
        character.appearances?.some((item) => isDramaRunning(item.status))
      ) ||
      detail.locations.some((item) => isDramaRunning(item.status)) ||
      detail.visualAssets.some((item) => isDramaRunning(item.status)) ||
      detail.storyboards.some((item) => isDramaRunning(item.videoStatus)))
  )
}

/** 生成任务可在项目尚无资产或分镜时返回空集合 */
export function normalizeDramaDetail(data) {
  if (!data?.project?.id) return null
  const detail = { ...data }
  for (const key of ['characters', 'locations', 'visualAssets', 'storyboards']) {
    detail[key] = Array.isArray(data[key]) ? data[key].filter(Boolean) : []
  }
  return detail
}
