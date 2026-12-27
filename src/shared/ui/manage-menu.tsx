import type { ComponentType } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/shared/ui/primitives/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/primitives/dropdown-menu'

export type ManageAction = {
  label: string
  icon: ComponentType
  onSelect: () => void
  /** Set apart at the end of the menu, in red. */
  destructive?: boolean
}

/** The one place for secondary actions, called the same everywhere. `name` tells screen readers what is managed. */
export function ManageMenu({ name, actions }: { name: string; actions: Array<ManageAction> }) {
  const safe = actions.filter((a) => !a.destructive)
  const destructive = actions.filter((a) => a.destructive)
  const item = (a: ManageAction) => (
    <DropdownMenuItem key={a.label} variant={a.destructive ? 'destructive' : 'default'} onSelect={a.onSelect}>
      <a.icon />
      {a.label}
    </DropdownMenuItem>
  )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" aria-label={`Gérer ${name}`}>
          Gérer
          <ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-56">
        {safe.map(item)}
        {safe.length > 0 && destructive.length > 0 ? <DropdownMenuSeparator /> : null}
        {destructive.map(item)}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
