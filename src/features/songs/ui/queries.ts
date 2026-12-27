import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { getSongFn, listSongsFn } from '@/features/songs/server/songs.functions'
import type { SongListParams } from '@/features/songs/domain/song'
import { songKeys } from './keys'

export const songQueries = {
  list: (params: SongListParams) =>
    queryOptions({
      queryKey: songKeys.list(params),
      queryFn: () => listSongsFn({ data: params }),
      // Keep the current page on screen while the next search/page loads.
      placeholderData: keepPreviousData,
    }),
  // Song + its files (with short-lived presigned URLs) and their group tags.
  detail: (songId: string) =>
    queryOptions({
      queryKey: songKeys.detail(songId),
      queryFn: () => getSongFn({ data: { songId } }),
      // Presigned file URLs expire after 15 minutes: renew them well before, also
      // while the page stays in the foreground.
      staleTime: 5 * 60 * 1000,
      refetchInterval: 5 * 60 * 1000,
    }),
}

export { songKeys }
