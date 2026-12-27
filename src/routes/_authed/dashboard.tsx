import { createFileRoute } from '@tanstack/react-router'
import { playlistQueries } from '@/features/playlists/ui/queries'
import { songQueries } from '@/features/songs/ui/queries'
import { FIRST_SONGS, FIRST_PLAYLISTS } from '@/features/playlists/ui/getting-started'
import { isManagerRole, sessionQueries } from '@/features/auth/ui/queries'
import { Dashboard } from '@/features/playlists/ui/dashboard-page'

export const Route = createFileRoute('/_authed/dashboard')({
  loader: async ({ context: { queryClient } }) => {
    const role = await queryClient.ensureQueryData(sessionQueries.role())
    // No active choir → nothing to load; the page offers the choir picker instead.
    if (role === null) return
    await Promise.all([
      queryClient.ensureQueryData(playlistQueries.upcoming()),
      // Managers see the first steps until the choir has a song and a playlist.
      ...(isManagerRole(role)
        ? [
            queryClient.ensureQueryData(songQueries.list(FIRST_SONGS)),
            queryClient.ensureQueryData(playlistQueries.list(FIRST_PLAYLISTS)),
          ]
        : []),
    ])
  },
  component: Dashboard,
})
