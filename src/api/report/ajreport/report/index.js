import request from '@/utils/request'

/** 报表基本信息（数据报表、大屏共用） */
/** 报表分页查询条件 */
/** 复制报表请求 */
// 按编码查询报表：只返回 id、code、name、type、status；打印模板、无权限、不可见均按不存在拒绝；
// silent 为 true 时以 SilentRequestError 拒绝，由调用方提示
export const getReportByCode = async(code, silent = false) => {
  return await request({
    method: 'get',
    url: '/report/aj/report/get-by-code',
    params: {
      code
    },
    silent
  })
}

// 浏览次数加一：查看页每次打开、首次加载成功后调用一次；权限同按编码查询，失败不提示
export const increaseReportViewCount = async(code) => {
  return await request({
    method: 'post',
    url: '/report/aj/report/increase-view-count',
    params: {
      code
    },
    silent: true
  })
}
