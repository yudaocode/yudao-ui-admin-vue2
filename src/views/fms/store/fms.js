import { isPositiveId, parseId } from '@/utils/id'
import Vue from 'vue'
import store from '@/store'
import { getTenantId, getVisitTenantId } from '@/utils/auth'
import { FmsClosingPeriodApi } from '@/api/fms/closing/period'
import { getAccountSetList } from '@/api/fms/config/account-set'
import { FmsAccountUserLevelEnum } from '@/api/fms/config/account-user'

export const FMS_ACCOUNT_SET_CACHE_KEY = 'fmsAccountSet'

// 账套选择和成员权限只能在同一用户、同一访问租户下使用
export function getAccountSetOwner() {
  const userId = store.getters.userId
  return userId ? [getTenantId(), getVisitTenantId(), userId].join(':') : undefined
}

export function readCachedAccountSet() {
  if (typeof localStorage === 'undefined') return undefined
  try {
    const accountSet = JSON.parse(localStorage.getItem(FMS_ACCOUNT_SET_CACHE_KEY) || 'null')
    const id = parseId(accountSet && accountSet.id)
    if (!isPositiveId(id) || !accountSet.owner || accountSet.owner !== getAccountSetOwner()) return undefined
    return {
      id,
      companyName: accountSet.companyName || '',
      level: Number(accountSet.level)
    }
  } catch (error) {
    return undefined
  }
}

function writeCachedAccountSet(accountSet) {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(FMS_ACCOUNT_SET_CACHE_KEY, JSON.stringify(accountSet))
  } catch (error) {
    return undefined
  }
}

function removeCachedAccountSet() {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(FMS_ACCOUNT_SET_CACHE_KEY)
  } catch (error) {
    return undefined
  }
}

const state = Vue.observable({
  accountSet: undefined,
  owner: undefined,
  currentMonth: undefined,
  accountSetList: [],
  accountSetListLoaded: false
})

const fmsStore = {
  get getAccountSet() {
    return state.owner === getAccountSetOwner() ? state.accountSet : undefined
  },
  get getAccountSetId() {
    return this.getAccountSet?.id
  },
  get getCurrentMonth() {
    return this.getAccountSet && state.currentMonth
  },
  get isAccountSetWritable() {
    const level = this.getAccountSet?.level
    return state.accountSetListLoaded &&
      (level === FmsAccountUserLevelEnum.OWNER || level === FmsAccountUserLevelEnum.WRITE)
  },
  get getAccountSetList() {
    return state.owner === getAccountSetOwner() ? state.accountSetList : []
  },
  loadAccountSetList(force) {
    const owner = getAccountSetOwner()
    if (!owner) return Promise.resolve([])
    if (state.owner !== owner) this.resetContext()
    if (state.accountSetListLoaded && !force) return Promise.resolve(state.accountSetList)
    return getAccountSetList().then(response => {
      if (owner !== getAccountSetOwner()) return []
      const rows = response.data
      state.accountSetList = rows
      state.accountSetListLoaded = true
      const accountSet = this.getAccountSet || readCachedAccountSet()
      const selected = state.accountSetList.find(item => accountSet && item.id === accountSet.id && item.initialized) ||
        state.accountSetList.find(item => item.defaultStatus && item.initialized) ||
        state.accountSetList.find(item => item.initialized)
      if (selected) {
        this.setAccountSet({
          id: selected.id,
          companyName: selected.companyName,
          level: selected.level
        })
      } else {
        this.clearAccountSet()
      }
      return state.accountSetList
    })
  },
  resetContext() {
    if (state.owner && state.owner !== getAccountSetOwner()) removeCachedAccountSet()
    state.accountSet = undefined
    state.currentMonth = undefined
    state.accountSetList = []
    state.accountSetListLoaded = false
    state.owner = getAccountSetOwner()
  },
  setAccountSet(accountSet) {
    if (!getAccountSetOwner()) return
    if (state.owner !== getAccountSetOwner()) this.resetContext()
    if (!accountSet || !accountSet.id) return
    if (!state.accountSet || state.accountSet.id !== accountSet.id) state.currentMonth = undefined
    const value = {
      id: parseId(accountSet.id),
      companyName: accountSet.companyName || '',
      level: Number(accountSet.level)
    }
    state.accountSet = value
    writeCachedAccountSet({ ...value, owner: state.owner })
  },
  loadCurrentMonth() {
    const owner = getAccountSetOwner()
    const accountSetId = this.getAccountSetId
    if (!accountSetId) return Promise.resolve(undefined)
    return FmsClosingPeriodApi.getCurrentMonth(accountSetId).then(response => {
      const currentMonth = response.data
      if (owner !== getAccountSetOwner() || this.getAccountSetId !== accountSetId) return undefined
      state.currentMonth = currentMonth
      return currentMonth
    })
  },
  clearAccountSet() {
    state.accountSet = undefined
    state.currentMonth = undefined
    removeCachedAccountSet()
  }
}

export function useFmsStore() {
  return fmsStore
}

export const useFmsStoreWithOut = () => fmsStore
