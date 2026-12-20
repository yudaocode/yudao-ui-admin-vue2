import { isPositiveId, parseId } from '@/utils/id'
import { readCachedAccountSet, useFmsStore } from '@/views/fms/store/fms'

export const FMS_ACCOUNT_SET_CACHE_KEY = 'fmsAccountSet'

export function readFmsAccountSetId(route) {
  const queryId = route && route.query && route.query.accountSetId
  const parsedQueryId = parseId(queryId)
  if (isPositiveId(parsedQueryId)) return parsedQueryId
  return parseId(useFmsStore().getAccountSetId) || readCachedAccountSet()?.id || 0
}

export function saveFmsAccountSet(accountSet) {
  if (!accountSet || !accountSet.id) return
  useFmsStore().setAccountSet({
    id: accountSet.id,
    companyName: accountSet.companyName,
    level: accountSet.level
  })
}
