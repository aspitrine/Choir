import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { SortDirection } from '@/shared/domain/sorting'
import { playlistQueries } from '@/features/playlists/ui/queries'
import { PlaylistsPage } from '@/features/playlists/ui/playlists-page'

const PlaylistsSearch = Schema.Struct({
  dir: Schema.optional(SortDirection),
})

export const Route = createFileRoute('/_authed/playlists/')({
  validateSearch: (search) => Schema.decodeUnknownSync(PlaylistsSearch)(search),
  loaderDeps: ({ search }) => ({ dir: search.dir ?? 'asc' }),
  loader: ({ deps, context: { queryClient } }) => 
    Promise.all([
      queryClient.ensureQueryData(playlistQueries.list(deps)),
      queryClient.ensureQueryData(playlistQueries.upcoming()),
    ]),
  component: PlaylistsPage,
})
