import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { SortDirection } from '@/shared/domain/sorting'
import { DEFAULT_SONG_SORT, SongSortColumn } from '@/features/songs/domain/song'
import { songQueries } from '@/features/songs/ui/queries'
import { SongsPage } from '@/features/songs/ui/songs-page'

const SongsSearch = Schema.Struct({
  q: Schema.optional(Schema.String),
  page: Schema.optional(Schema.Number),
  sort: Schema.optional(SongSortColumn),
  dir: Schema.optional(SortDirection),
})

export const Route = createFileRoute('/_authed/songs/')({
  validateSearch: (search) => Schema.decodeUnknownSync(SongsSearch)(search),
  loaderDeps: ({ search }) => ({
    q: search.q ?? '',
    page: search.page ?? 1,
    sort: search.sort ?? DEFAULT_SONG_SORT.sort,
    dir: search.dir ?? DEFAULT_SONG_SORT.dir,
  }),
  loader: ({ deps, context: { queryClient } }) => queryClient.ensureQueryData(songQueries.list(deps)),
  component: SongsPage,
})
