import { Link } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { ArrowRight, CalendarDays, ListMusic, Music, UserPlus, Users } from 'lucide-react'
import { Button } from '@/shared/ui/primitives/button'
import { EmptyState, IconTile, Page, PageHeader, RowContent, rowClass } from '@/shared/ui/page'
import { playlistQueries } from '@/features/playlists/ui/queries'
import { songQueries } from '@/features/songs/ui/queries'
import { useSession } from '@/features/auth/ui/auth-client'
import { useIsManager, useRole } from '@/features/auth/ui/queries'
import { FIRST_PLAYLISTS, FIRST_SONGS, GettingStarted } from '@/features/playlists/ui/getting-started'
import { PlaylistRows } from '@/features/playlists/ui/playlist-rows'
import { formatEventDate } from '@/shared/ui/lib/dates'

export function Dashboard() {
  const role = useRole()
  const isManager = useIsManager()
  const { data: session } = useSession()

  return (
    <Page>
      <PageHeader title="Accueil" description={session ? `Bonjour ${session.user.name}` : 'Bonjour'} />
      {role === null ? (
        <EmptyState icon={Users} title="Aucune chorale active">
          Appuyez sur « Sélectionner une chorale », en haut de l'écran, pour choisir votre chorale ou en créer une.
        </EmptyState>
      ) : isManager ? (
        <ManagerHome />
      ) : (
        <ChoirHome isManager={false} />
      )}
    </Page>
  )
}

/** A new choir sees its first steps and nothing else to choose from. */
function ManagerHome() {
  const { data: songs } = useSuspenseQuery(songQueries.list(FIRST_SONGS))
  const { data: playlists } = useSuspenseQuery(playlistQueries.list(FIRST_PLAYLISTS))
  const hasSongs = songs.total > 0
  const hasPlaylists = playlists.length > 0
  return hasSongs && hasPlaylists ? (
    <ChoirHome isManager />
  ) : (
    <GettingStarted hasSongs={hasSongs} hasPlaylists={hasPlaylists} />
  )
}

function ChoirHome({ isManager }: { isManager: boolean }) {
  return (
    <>
      <UpcomingPlaylists isManager={isManager} />
      <QuickAccess isManager={isManager} />
    </>
  )
}

function UpcomingPlaylists({ isManager }: { isManager: boolean }) {
  const { data: upcoming } = useSuspenseQuery(playlistQueries.upcoming())
  // Soonest first, undated last: only a dated playlist can be the next event.
  const next = upcoming[0]?.nextEventDate ? upcoming[0] : null
  const others = next ? upcoming.slice(1) : upcoming

  if (upcoming.length === 0) {
    return (
      <EmptyState icon={CalendarDays} title="Rien de prévu pour l'instant">
        {isManager
          ? "Ajoutez une date à une playlist pour qu'elle s'affiche ici."
          : "Les prochaines répétitions et les concerts s'afficheront ici."}
      </EmptyState>
    )
  }

  return (
    <>
      {next?.nextEventDate ? (
        <section className="space-y-4 rounded-xl bg-secondary p-5 text-secondary-foreground sm:p-7">
          <p className="flex items-center gap-2 font-medium">
            <CalendarDays className="size-5" aria-hidden />
            Prochain rendez-vous
          </p>
          <div className="space-y-1">
            <h2 className="text-2xl font-bold break-words sm:text-3xl">{next.playlist.name}</h2>
            <p className="text-lg">{formatEventDate(next.nextEventDate)}</p>
          </div>
          <Button size="lg" className="w-full sm:w-auto" asChild>
            <Link to="/playlists/$playlistId" params={{ playlistId: next.playlist.id }}>
              Voir les chants
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </section>
      ) : null}
      {others.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">{next ? 'Ensuite' : 'Vos playlists'}</h2>
          <PlaylistRows
            label={next ? 'Ensuite' : 'Vos playlists'}
            rows={others.map((u) => ({ ...u.playlist, nextEventDate: u.nextEventDate }))}
          />
        </section>
      ) : null}
    </>
  )
}

function QuickAccess({ isManager }: { isManager: boolean }) {
  const links = [
    { to: '/songs', icon: Music, title: 'Trouver un chant', detail: 'Écouter ou lire une partition' },
    {
      to: '/playlists',
      icon: ListMusic,
      title: 'Voir les playlists',
      detail: isManager ? 'Préparer une répétition ou un concert' : 'Les chants de chaque répétition',
    },
    ...(isManager
      ? [{ to: '/members' as const, icon: UserPlus, title: "Inviter quelqu'un", detail: 'Donner accès à la chorale' }]
      : []),
  ] as const
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Que voulez-vous faire ?</h2>
      <ul className="grid gap-3 lg:grid-cols-3">
        {links.map((l) => (
          <li key={l.to} className="overflow-hidden rounded-xl border bg-card">
            <Link to={l.to} className={`${rowClass} h-full`}>
              <RowContent lead={<IconTile icon={l.icon} />} title={l.title} detail={l.detail} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
