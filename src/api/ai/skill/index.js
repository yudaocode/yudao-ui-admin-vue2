import request from '@/utils/request'

/** AI 技能信息 */
/** AI 技能文件信息 */
// AI 技能 API
export const SkillApi = {
  // 查询技能分页（控制台，ai:skill:query）
  getSkillPage: async(params) => {
    return await request({ method: 'get', url: `/ai/skill/page`, params })
  },
  // 查询我的技能分页
  getSkillMyPage: async(params) => {
    return await request({ method: 'get', url: `/ai/skill/my-page`, params })
  },
  // 查询技能市场分页
  getSkillMarketPage: async(params) => {
    return await request({ method: 'get', url: `/ai/skill/market-page`, params })
  },
  // 查询技能详情：本人的、公开的，或拥有发布权限的管理员可看
  getSkill: async(id) => {
    return await request({ method: 'get', url: `/ai/skill/get?id=` + id })
  },
  // 查询当前用户可用的技能精简列表：只有编号、名称、描述
  getSkillSimpleList: async() => {
    return await request({ method: 'get', url: `/ai/skill/simple-list` })
  },
  // 新增我的技能
  createSkillMy: async(data) => {
    return await request({ method: 'post', url: `/ai/skill/create-my`, data })
  },
  importSkillGitMy(data) {
    return request({ url: '/ai/skill/import-git-my', method: 'post', data, timeout: 120000 })
  },
  uploadSkillZip(file, preview, overwrite = false) {
    const data = new FormData()
    data.append('file', file)
    if (!preview) data.append('overwrite', String(overwrite))
    return request({
      url: preview ? '/ai/skill/import-zip-preview-my' : '/ai/skill/import-zip-my',
      method: 'post',
      headers: { 'Content-Type': 'multipart/form-data' },
      data
    })
  },
  // AI 生成 SKILL.md 草稿：按需求说明生成整篇，不带当前内容；只返回文本，不落库
  generateSkillDraft: async(data) => {
    return await request({ method: 'post', url: `/ai/skill/generate-draft`, data, timeout: 120000 })
  },
  // AI 优化 / 改写 SKILL.md 草稿：基于非空的当前内容；只返回文本，不落库
  optimizeSkillDraft: async(data) => {
    return await request({ method: 'post', url: `/ai/skill/optimize-draft`, data, timeout: 120000 })
  },
  // 修改我的技能
  updateSkillMy: async(data) => {
    return await request({ method: 'put', url: `/ai/skill/update-my`, data })
  },
  // 上架/下架技能到市场（控制台，ai:skill:publish）
  updateSkillPublicStatus: async(id, publicStatus) => {
    return await request({
      method: 'put',
      url: `/ai/skill/update-public-status`,
      params: {
        id,
        publicStatus
      }
    })
  },
  // 删除我的技能
  deleteSkillMy: async(id) => {
    return await request({ method: 'delete', url: `/ai/skill/delete-my?id=` + id })
  }
}

// AI 技能文件 API
export const SkillFileApi = {
  // 查询技能文件列表
  getSkillFileList: async(skillId) => {
    return await request({ method: 'get', url: `/ai/skill/file/list?skillId=` + skillId })
  },
  // 查询技能文件详情
  getSkillFile: async(id) => {
    return await request({ method: 'get', url: `/ai/skill/file/get?id=` + id })
  },
  // 新增技能文件
  createSkillFile: async(data) => {
    return await request({ method: 'post', url: `/ai/skill/file/create`, data })
  },
  // 重命名技能文件
  renameSkillFile: async(data) => {
    return await request({ method: 'put', url: `/ai/skill/file/rename`, data })
  },
  // 移动技能文件
  moveSkillFile: async(data) => {
    return await request({ method: 'put', url: `/ai/skill/file/move`, data })
  },
  // 修改技能文件内容
  updateSkillFileContent: async(data) => {
    return await request({ method: 'put', url: `/ai/skill/file/update-content`, data })
  },
  // 删除技能文件
  deleteSkillFile: async(id) => {
    return await request({ method: 'delete', url: `/ai/skill/file/delete?id=` + id })
  }
}
