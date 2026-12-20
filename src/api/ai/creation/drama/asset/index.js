import request from '@/utils/request'
// 动作参考视频
// 视觉资产的参考图：道具使用 referenceImageUrl、shotNumbers；关键帧使用 urls、propsVersion、previousImageUrl
const GENERATE_TIMEOUT = 5 * 60 * 1000 // 同步调用模型生成，超时时间放宽到 5 分钟

// AI 短剧资产 API：角色、角色形象、场景、视觉资产、音频
export const DramaAssetApi = {
  createCharacter: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/asset/character/create`, data })
  },
  updateCharacter: async(data) => {
    return await request({ method: 'put', url: `/ai/drama/asset/character/update`, data })
  },
  deleteCharacter: async(id) => {
    return await request({ method: 'delete', url: `/ai/drama/asset/character/delete?id=${id}` })
  },
  createAppearance: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/asset/appearance/create`, data })
  },
  updateAppearance: async(data) => {
    return await request({ method: 'put', url: `/ai/drama/asset/appearance/update`, data })
  },
  deleteAppearance: async(id) => {
    return await request({ method: 'delete', url: `/ai/drama/asset/appearance/delete?id=${id}` })
  },
  generateAppearanceImage: async(id, modelId) => {
    return await request({
      method: 'post',
      url: `/ai/drama/asset/appearance/generate-image`,
      data: {
        id,
        modelId
      }
    })
  },
  deleteAppearanceCandidate: async(id, index) => {
    return await request({
      method: 'delete',
      url: `/ai/drama/asset/appearance/delete-candidate?id=${id}&index=${index}`
    })
  },
  undoAppearanceImage: async(id) => {
    return await request({ method: 'put', url: `/ai/drama/asset/appearance/undo-image?id=${id}` })
  },
  createLocation: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/asset/location/create`, data })
  },
  updateLocation: async(data) => {
    return await request({ method: 'put', url: `/ai/drama/asset/location/update`, data })
  },
  deleteLocation: async(id) => {
    return await request({ method: 'delete', url: `/ai/drama/asset/location/delete?id=${id}` })
  },
  generateLocationImage: async(id, modelId) => {
    return await request({
      method: 'post',
      url: `/ai/drama/asset/location/generate-image`,
      data: {
        id,
        modelId
      }
    })
  },
  deleteLocationCandidate: async(id, index) => {
    return await request({
      method: 'delete',
      url: `/ai/drama/asset/location/delete-candidate?id=${id}&index=${index}`
    })
  },
  undoLocationImage: async(id) => {
    return await request({ method: 'put', url: `/ai/drama/asset/location/undo-image?id=${id}` })
  },
  createVisualAsset: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/asset/visual-asset/create`, data })
  },
  updateVisualAsset: async(data) => {
    return await request({ method: 'put', url: `/ai/drama/asset/visual-asset/update`, data })
  },
  deleteVisualAsset: async(id) => {
    return await request({ method: 'delete', url: `/ai/drama/asset/visual-asset/delete?id=${id}` })
  },
  generateVisualAssetImage: async(id, modelId) => {
    return await request({
      method: 'post',
      url: `/ai/drama/asset/visual-asset/generate-image`,
      data: {
        id,
        modelId
      }
    })
  },
  // 撤销道具、关键帧的上次出图：与最近的历史版本互换
  undoVisualAssetImage: async(id) => {
    return await request({ method: 'put', url: `/ai/drama/asset/visual-asset/undo-image?id=${id}` })
  },
  generateMissingImages: async(projectId, modelId) => {
    return await request({
      method: 'post',
      url: `/ai/drama/asset/generate-missing-images`,
      data: {
        id: projectId,
        modelId
      }
    })
  },
  createAudio: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/asset/audio/create`, data })
  },
  // 修改配乐、参考音频：名称、使用的分镜、音量、起始偏移
  updateAudio: async(data) => {
    return await request({ method: 'put', url: `/ai/drama/asset/audio/update`, data })
  },
  generateAudio: async(data) => {
    return await request({
      method: 'post',
      url: `/ai/drama/asset/audio/generate`,
      data,
      timeout: GENERATE_TIMEOUT
    })
  },
  selectAudio: async(id) => {
    return await request({ method: 'put', url: `/ai/drama/asset/audio/select?id=${id}` })
  },
  deleteAudio: async(id) => {
    return await request({ method: 'delete', url: `/ai/drama/asset/audio/delete?id=${id}` })
  },
  // 选用 AI 音乐为配乐
  createMusicAudio: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/asset/audio/create-music`, data })
  },
  // ========== 动作参考 ==========

  createMotionReference: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/asset/motion-reference/create`, data })
  },
  deleteMotionReference: async(id) => {
    return await request({ method: 'delete', url: `/ai/drama/asset/motion-reference/delete?id=${id}` })
  }
}
