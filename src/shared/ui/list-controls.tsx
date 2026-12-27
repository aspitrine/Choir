import { ArrowUpDown, Search } from 'lucide-react'
import type { Sort, SortDirection } from '@/shared/domain/sorting'
import { Input } from '@/shared/ui/primitives/input'
import { Select } from '@/shared/ui/primitives/select'

export function SearchInput({
  value,
  onChange,
  placeholder,
  autoFocus,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  autoFocus?: boolean
}) {
  return (
    <div className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute top-3 left-3 size-5 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        className="pl-10"
        aria-label={placeholder.replace('…', '')}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

/** Sort order in plain words ("Titre, de A à Z"), usable where column headers don't fit. */
export function SortSelect<Column extends string>({
  columns,
  current,
  onSort,
}: {
  columns: ReadonlyArray<{ column: NoInfer<Column>; label: string }>
  current: Sort<Column>
  onSort: (sort: Sort<Column>) => void
}) {
  const directions: Array<{ dir: SortDirection; label: string }> = [
    { dir: 'asc', label: 'de A à Z' },
    { dir: 'desc', label: 'de Z à A' },
  ]
  const options = columns.flatMap(({ column, label }) =>
    directions.map((d) => ({ value: `${column}:${d.dir}`, label: `${label}, ${d.label}`, sort: { sort: column, dir: d.dir } })),
  )
  return (
    <Select
      aria-label="Trier"
      icon={<ArrowUpDown aria-hidden />}
      // Fixed width: the search field next to it must not move with the chosen order.
      className="sm:w-64 sm:shrink-0"
      value={`${current.sort}:${current.dir}`}
      options={options}
      onChange={(value) => {
        const picked = options.find((o) => o.value === value)
        if (picked) onSort(picked.sort)
      }}
    />
  )
}
