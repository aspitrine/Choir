import { useId, type ComponentType, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/shared/ui/lib/utils'

type Icon = ComponentType<{ className?: string }>

export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 md:px-10 md:py-10">{children}</div>
}

/** Where am I, what is this page for, and its one main action. */
export function PageHeader({
  title,
  description,
  back,
  action,
}: {
  title: string
  description?: ReactNode
  back?: ReactNode
  action?: ReactNode
}) {
  return (
    <header className="space-y-3">
      {back}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-3xl font-bold tracking-tight break-words">{title}</h1>
          {description ? <div className="text-base text-muted-foreground">{description}</div> : null}
        </div>
        {action ? <div className="flex shrink-0 flex-col gap-2 has-[[aria-haspopup=menu]]:items-start sm:flex-row">{action}</div> : null}
      </div>
    </header>
  )
}

export function BackLink({ to, children }: { to: '/songs' | '/playlists'; children: ReactNode }) {
  return (
    <Link to={to} className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 font-medium text-primary hover:underline">
      <ArrowLeft className="size-5" aria-hidden />
      {children}
    </Link>
  )
}

export function Section({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn('space-y-4 rounded-xl border bg-card p-4 sm:p-5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 id={id} className="text-xl font-semibold">
            {title}
          </h2>
          {description ? <p className="text-muted-foreground">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function IconTile({ icon: Icon, className }: { icon: Icon; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('flex size-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground', className)}
    >
      <Icon className="size-5" />
    </span>
  )
}

/** Says what is missing and offers the next step, instead of a bare "no result". */
export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: Icon
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-input bg-card px-4 py-10 text-center">
      <IconTile icon={icon} />
      <p className="text-xl font-semibold">{title}</p>
      {children ? <p className="max-w-md text-muted-foreground">{children}</p> : null}
      {action}
    </div>
  )
}

export function List({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul aria-label={label} className="divide-y overflow-hidden rounded-xl border bg-card">
      {children}
    </ul>
  )
}

/** Clickable list line: put it on a link or a button so the whole line is the target. */
export const rowClass =
  'flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'

/** `arrow={false}` hides the arrow of a line that opens nothing, but keeps its space. */
export function RowContent({
  lead,
  title,
  detail,
  arrow = true,
}: {
  lead?: ReactNode
  title: string
  detail?: ReactNode
  arrow?: boolean
}) {
  return (
    <>
      {lead}
      <span className="min-w-0 flex-1">
        <span className="block text-lg leading-snug font-medium break-words">{title}</span>
        {detail ? <span className="block text-muted-foreground">{detail}</span> : null}
      </span>
      <ChevronRight className={cn('size-5 shrink-0 text-primary', !arrow && 'invisible')} aria-hidden />
    </>
  )
}
