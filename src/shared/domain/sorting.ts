import { Schema } from 'effect'

export const SortDirection = Schema.Literal('asc', 'desc')
export type SortDirection = typeof SortDirection.Type

export interface Sort<Column extends string> {
  sort: Column
  dir: SortDirection
}

/** Clicking the sorted column flips its direction; another column starts ascending. */
export function toggleSort<Column extends string>(current: Sort<Column>, column: Column): Sort<Column> {
  return { sort: column, dir: current.sort === column && current.dir === 'asc' ? 'desc' : 'asc' }
}
