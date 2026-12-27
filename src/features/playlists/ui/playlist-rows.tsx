import { Link } from '@tanstack/react-router'
import { ListMusic } from 'lucide-react'
import { IconTile, List, RowContent, rowClass } from '@/shared/ui/page'
import { eventDayAndMonth, formatEventDate } from '@/shared/ui/lib/dates'

type Row = { id: string; name: string; description: string | null; nextEventDate: string | Date | null }

export function PlaylistRows({ rows, label }: { rows: ReadonlyArray<Row>; label: string }) {
  return (
    <List label={label}>
      {rows.map((p) => (
        <li key={p.id}>
          <Link to="/playlists/$playlistId" params={{ playlistId: p.id }} className={rowClass}>
            <RowContent
              lead={p.nextEventDate ? <DateTile date={p.nextEventDate} /> : <IconTile icon={ListMusic} />}
              title={p.name}
              detail={p.nextEventDate ? formatEventDate(p.nextEventDate) : p.description}
            />
          </Link>
        </li>
      ))}
    </List>
  )
}

/** The full date is written next to it: hidden from screen readers. */
function DateTile({ date }: { date: string | Date }) {
  const { day, month } = eventDayAndMonth(date)
  return (
    <span
      aria-hidden
      className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-secondary py-1 leading-tight text-secondary-foreground"
    >
      <span className="text-lg font-bold">{day}</span>
      <span className="text-base">{month}</span>
    </span>
  )
}
