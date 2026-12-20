import request from '@/utils/request'
// 出场角色：引用一个形象，并指定站位
// 表演指导
// 连续性设置：只列出工作台编辑的字段，其它规划字段原样保留
// 镜头视频提交记录
// 镜头声音预览：生成镜头视频时使用的发言角色、参考音频
// AI 短剧分镜 API
export const DramaStoryboardApi = {
  // 新增分镜：返回分镜编号
  createStoryboard: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/storyboard/create`, data })
  },
  updateStoryboard: async(data) => {
    return await request({ method: 'put', url: `/ai/drama/storyboard/update`, data })
  },
  deleteStoryboard: async(id) => {
    return await request({ method: 'delete', url: `/ai/drama/storyboard/delete?id=${id}` })
  },
  // 获得分镜：包括历史剧本版本的分镜；不存在时为空
  getStoryboard: async(id) => {
    return await request({ method: 'get', url: `/ai/drama/storyboard/get?id=${id}` })
  },
  // 获得剧本版本的分镜列表：只读查看历史版本
  getStoryboardList: async(scriptId) => {
    return await request({ method: 'get', url: `/ai/drama/storyboard/list?scriptId=${scriptId}` })
  },
  // 生成镜头视频：requestId 每次点击生成一个，网络重试时沿用
  generateStoryboardVideo: async(id, modelId, resolution, requestId) => {
    return await request({
      method: 'post',
      url: `/ai/drama/storyboard/generate-video`,
      data: {
        id,
        modelId,
        resolution,
        requestId
      }
    })
  },
  generateStoryboardVideoBatch: async(projectId, modelId, resolution) => {
    return await request({
      method: 'post',
      url: `/ai/drama/storyboard/generate-video-batch`,
      data: {
        id: projectId,
        modelId,
        resolution
      }
    })
  },
  // 生成关键帧：有修正说明时，以当前关键帧为参考修正构图
  generateStoryboardFrame: async(id, modelId, revisePrompt) => {
    return await request({
      method: 'post',
      url: `/ai/drama/storyboard/generate-frame`,
      data: {
        id,
        modelId,
        revisePrompt
      }
    })
  },
  // 承接上一镜头：上一镜头视频的尾帧作为本镜的起始帧
  usePreviousLastFrame: async(id) => {
    return await request({ method: 'put', url: `/ai/drama/storyboard/use-previous-last-frame?id=${id}` })
  },
  // 素材图片渲染为镜头视频
  renderStoryboardMaterial: async(id) => {
    return await request({ method: 'post', url: `/ai/drama/storyboard/render-material?id=${id}` })
  },
  // 批量生成关键帧：当前剧本中镜头序号在范围内、还没有关键帧的镜头
  generateStoryboardFrameBatch: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/storyboard/generate-frame-batch`, data })
  },
  // 导入外部视频为镜头视频
  importStoryboardVideo: async(id, fileUrl) => {
    return await request({
      method: 'post',
      url: `/ai/drama/storyboard/import-video`,
      data: {
        id,
        fileUrl
      }
    })
  },
  // ========== 声音 ==========

  getStoryboardVoice: async(id) => {
    return await request({ method: 'get', url: `/ai/drama/storyboard/get-voice?id=${id}` })
  },
  // 设置发言角色：为空时按台词自动识别
  updateStoryboardSpeakers: async(id, characterIds) => {
    return await request({
      method: 'put',
      url: `/ai/drama/storyboard/update-speakers`,
      data: {
        id,
        characterIds
      }
    })
  },
  // ========== 视频提交记录 ==========

  getVideoSubmissionList: async(storyboardId) => {
    return await request({
      method: 'get',
      url: `/ai/drama/storyboard/video-submission/list?storyboardId=${storyboardId}`
    })
  },
  // 提交结果未知：填写在服务商控制台核对到的任务编号
  resolveVideoSubmission: async(id, taskId) => {
    return await request({
      method: 'put',
      url: `/ai/drama/storyboard/video-submission/resolve`,
      data: {
        id,
        taskId
      }
    })
  },
  // 提交结果未知：确认服务商未创建任务
  confirmVideoSubmissionFail: async(id) => {
    return await request({
      method: 'put',
      url: `/ai/drama/storyboard/video-submission/confirm-fail?id=${id}`
    })
  },
  // 使用提交记录的视频：previous 为 true 时恢复提交前的视频
  useVideoSubmission: async(id, previous) => {
    return await request({
      method: 'put',
      url: `/ai/drama/storyboard/video-submission/use-video?id=${id}&previous=${previous}`
    })
  }
}
