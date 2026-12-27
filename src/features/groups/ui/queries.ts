import { queryOptions } from '@tanstack/react-query'
import { listGroupsFn, searchGroupsFn } from '@/features/groups/server/groups.functions'
import type { GroupSearchParams } from '@/features/groups/domain/group'
import { groupKeys } from './keys'

export const groupQueries = {
  /** Every group, for pickers. */
  options: () => queryOptions({ queryKey: groupKeys.options(), queryFn: () => listGroupsFn() }),
  search: (params: GroupSearchParams) =>
    queryOptions({ queryKey: groupKeys.search(params), queryFn: () => searchGroupsFn({ data: params }) }),
}

export { groupKeys }
