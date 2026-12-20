import { getSimpleDictDataList } from '@/api/system/dict/data'

let loadSequence = 0

const state = {
  /**
   * 数据字典 MAP
   * key：数据字典大类枚举值 dictType
   * dictValue：数据字典小类数值 {dictValue: '', dictLabel: ''} 的数组
   */
  dictDatas: {}
}

const mutations = {
  SET_DICT_DATAS: (state, dictDatas) => {
    state.dictDatas = dictDatas
  }
}

const actions = {
  loadDictDatas({ commit }, { clearOnFailure = false } = {}) {
    const sequence = ++loadSequence
    return getSimpleDictDataList().then(response => {
      // 如果未加载到数据，则直接返回
      if (!response || !response.data) {
        if (clearOnFailure && sequence === loadSequence) commit('SET_DICT_DATAS', {})
        return
      }
      // 仅应用最后一次请求，避免旧响应覆盖新缓存
      if (sequence !== loadSequence) return
      // 设置数据
      const dictDataMap = {}
      response.data.forEach(dictData => {
        // 获得 dictType 层级
        const enumValueObj = dictDataMap[dictData.dictType]
        if (!enumValueObj) {
          dictDataMap[dictData.dictType] = []
        }
        // 处理 dictValue 层级
        dictDataMap[dictData.dictType].push({
          value: dictData.value,
          label: dictData.label,
          colorType: dictData.colorType,
          cssClass: dictData.cssClass
        })
      })
      // 存储到 Store 中
      commit('SET_DICT_DATAS', dictDataMap)
    }, error => {
      // 普通刷新保留上一次成功缓存，登录初始化失败时清理旧用户字典
      if (clearOnFailure && sequence === loadSequence) commit('SET_DICT_DATAS', {})
      console.error('字典缓存刷新失败:', error)
      return Promise.reject(error)
    })
  }
}

export default {
  namespaced: true,
  state,
  mutations,
  actions
}
