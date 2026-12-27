import { queryOptions } from '@tanstack/react-query'
import { getPlaylistFn, listPlaylistsFn, listUpcomingPlaylistsFn } from '@/features/playlists/server/playlists.functions'
import { listShareLinksFn } from '@/features/sharing/server/sharing.functions'
import type { PlaylistListParams } from '@/features/playlists/domain/playlist'
import { playlistKeys } from './keys'

export const playlistQueries = {
  list: (params: PlaylistListParams) =>
    queryOptions({ queryKey: playlistKeys.list(params), queryFn: () => listPlaylistsFn({ data: params }) }),
  upcoming: () => queryOptions({ queryKey: playlistKeys.upcoming(), queryFn: () => listUpcomingPlaylistsFn() }),
  /** Playlist, its ordered items and its event dates. */
  detail: (playlistId: string) =>
    queryOptions({ queryKey: playlistKeys.detail(playlistId), queryFn: () => getPlaylistFn({ data: { playlistId } }) }),
  shareLinks: (playlistId: string) =>
    queryOptions({
      queryKey: playlistKeys.shareLinks(playlistId),
      queryFn: () => listShareLinksFn({ data: { playlistId } }),
    }),
}

export { playlistKeys }
