// DONE @AI：应该按照模块，拆分下 api 噢；（按后端 Controller 拆为 project、script、asset、storyboard、task 五个模块，各自导出 VO 与 DramaXxxApi；原 index.ts 删除）
import request from '@/utils/request'

// AI 短剧项目 VO
// AI 短剧项目创建 / 修改 Request VO
// AI 短剧公开项目 VO
// AI 短剧合成成片 Request VO
// AI 短剧项目详情 VO：工作台、管理端只读查看
// AI 短剧项目 API
export const DramaProjectApi = {
  // ---------- 项目：我的 ----------
  createProject: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/project/create`, data })
  },
  updateProjectMy: async(data) => {
    return await request({ method: 'put', url: `/ai/drama/project/update-my`, data })
  },
  deleteProjectMy: async(id) => {
    return await request({ method: 'delete', url: `/ai/drama/project/delete-my?id=${id}` })
  },
  getProjectMyPage: async(params) => {
    return await request({ method: 'get', url: `/ai/drama/project/my-page`, params })
  },
  getProjectDetailMy: async(id, silent = false) => {
    return await request({ method: 'get', url: `/ai/drama/project/get-detail-my?id=${id}`, silent })
  },
  composeProject: async(data) => {
    return await request({ method: 'post', url: `/ai/drama/project/compose`, data })
  },
  // ---------- 项目：短剧市场 ----------
  getProjectMarketPage: async(params) => {
    return await request({ method: 'get', url: `/ai/drama/project/market-page`, params })
  },
  getProjectMarketDetail: async(id) => {
    return await request({ method: 'get', url: `/ai/drama/project/market-detail?id=${id}` })
  },
  // ---------- 项目：管理 ----------
  getProjectPage: async(params) => {
    return await request({ method: 'get', url: `/ai/drama/project/page`, params })
  },
  getProjectDetail: async(id) => {
    return await request({ method: 'get', url: `/ai/drama/project/get-detail?id=${id}` })
  },
  updateProjectPublicStatus: async(id, publicStatus) => {
    return await request({
      method: 'put',
      url: `/ai/drama/project/update-public`,
      data: {
        id,
        publicStatus
      }
    })
  },
  deleteProject: async(id) => {
    return await request({ method: 'delete', url: `/ai/drama/project/delete?id=${id}` })
  }
}
