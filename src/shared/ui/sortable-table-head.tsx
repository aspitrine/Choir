import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { Sort } from '@/shared/domain/sorting'
import { TableHead } from '@/shared/ui/primitives/table'

/** Column header that sorts its table when clicked. */
export function SortableTableHead<Column extends string>({
  label,
  column,
  current,
  onSort,
}: {
  label: string
  column: NoInfer<Column>
  current: Sort<Column>
  onSort: (column: Column) => void
}) {
  const active = current.sort === column
  const Icon = !active ? ArrowUpDown : current.dir === 'asc' ? ArrowUp : ArrowDown

  return (
    <TableHead aria-sort={!active ? undefined : current.dir === 'asc' ? 'ascending' : 'descending'}>
      <button
        type="button"
        className="inline-flex cursor-pointer items-center gap-1 rounded-sm hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onClick={() => onSort(column)}
      >
        {label}
        <Icon aria-hidden className={active ? 'size-3.5' : 'size-3.5 text-muted-foreground/50'} />
      </button>
    </TableHead>
  )
}
