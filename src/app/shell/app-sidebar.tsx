import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { ChevronsUpDown, CircleUser, House, ListMusic, LogOut, Music, Tag, Users } from 'lucide-react'
import { Button } from '@/shared/ui/primitives/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/primitives/dropdown-menu'
import { OrgSwitcher } from '@/features/organizations/ui/org-switcher'
import { signOut, useSession } from '@/features/auth/ui/auth-client'
import { isManagerRole } from '@/features/auth/ui/queries'
import { clearIdentity } from '@/shared/ui/lib/analytics'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Accueil', icon: House },
  { to: '/songs', label: 'Chants', icon: Music },
  { to: '/playlists', label: 'Playlists', icon: ListMusic },
  { to: '/groups', label: 'Groupes', icon: Tag },
  { to: '/members', label: 'Membres', icon: Users },
] as const

function leave() {
  void signOut({
    fetchOptions: {
      onSuccess: () => {
        clearIdentity()
        window.location.assign('/')
      },
    },
  })
}

/** Who is signed in, and the way out; `children` is the button that opens it. */
function AccountMenu({ align, children }: { align: 'start' | 'end'; children: ReactNode }) {
  const { data: session } = useSession()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-auto max-w-[calc(100vw-1.5rem)] min-w-56">
        {session ? (
          <>
            <DropdownMenuLabel className="px-3 py-2 text-sm font-normal">
              Connecté avec
              <span className="block text-base font-medium break-all text-foreground">{session.user.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem onSelect={leave}>
          <LogOut />
          Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * Side column on computers; on phones the same entries, with the same words, stay
 * visible at the bottom of the screen instead of hiding behind a menu button.
 */
export function AppSidebar({ role }: { role: string | null }) {
  const { data: session } = useSession()
  const name = session?.user.name
  // Without an active choir only the home page is reachable.
  const items = NAV_ITEMS.filter((item) =>
    item.to === '/dashboard' ? true : item.to === '/members' ? isManagerRole(role) : role !== null,
  )

  return (
    <aside className="contents md:sticky md:top-0 md:flex md:h-[calc(100dvh-var(--player-height))] md:flex-col md:gap-6 md:border-r md:bg-card md:p-4">
      <div className="flex items-center justify-between gap-2 border-b bg-card px-3 py-2 md:border-0 md:p-0">
        <OrgSwitcher />
        <AccountMenu align="end">
          <Button variant="ghost" className="px-2 md:hidden">
            <CircleUser aria-hidden />
            Compte
          </Button>
        </AccountMenu>
      </div>

      <nav
        aria-label="Menu principal"
        data-bottom-nav
        className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card px-1 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] md:static md:flex-1 md:flex-col md:gap-1 md:overflow-y-auto md:border-0 md:p-0"
      >
        {items.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ includeSearch: false }}
            className="flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-sm font-medium text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring data-[status=active]:bg-secondary data-[status=active]:text-secondary-foreground md:min-h-12 md:flex-none md:flex-row md:justify-start md:gap-3 md:px-3 md:text-base"
          >
            <item.icon className="size-5 shrink-0" aria-hidden />
            {item.label}
          </Link>
        ))}
      </nav>

      <AccountMenu align="start">
        <button
          type="button"
          className="hidden min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl border p-2 text-left outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-accent md:flex"
        >
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground uppercase"
          >
            {name?.slice(0, 1)}
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate font-medium">{name}</span>
            <span className="block text-sm text-muted-foreground">Mon compte</span>
          </span>
          <ChevronsUpDown className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      </AccountMenu>
    </aside>
  )
}
