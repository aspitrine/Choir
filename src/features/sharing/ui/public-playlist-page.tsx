import { useEffect, useState } from 'react'
import { Download, Music } from 'lucide-react'
import { IconTile, RowContent, rowClass } from '@/shared/ui/page'
import { Card, CardDescription, CardHeader, CardTitle } from '@/shared/ui/primitives/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/shared/ui/primitives/dialog'
import { PdfViewer } from '@/shared/ui/media/pdf-viewer'
import { AudioPlayer } from '@/shared/ui/media/audio-player'
import { SharedBundles, publicFileUrl } from '@/features/sharing/ui/shared-bundles'
import { useSuspenseQuery } from '@tanstack/react-query'
import { publicQueries } from '@/features/sharing/ui/queries'
import { getRouteApi } from '@tanstack/react-router'
import { recordingsFirst } from '@/features/songs/domain/asset'
import { track } from '@/shared/ui/lib/analytics'
import { trackDownload, type MediaContext } from '@/shared/ui/media/media-analytics'

const routeApi = getRouteApi('/s/$token')

type PlaylistItem = ReturnType<typeof routeApi.useLoaderData>['items'][number]
type PlaylistAsset = PlaylistItem['assets'][number]

export function LinkNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center p-8">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Lien introuvable</CardTitle>
          <CardDescription>Ce lien n'est plus actif. Demandez-en un nouveau à la personne qui vous l'a envoyé.</CardDescription>
        </CardHeader>
      </Card>
    </div>
  )
}

export function PublicPlaylistPage() {
  const { token } = routeApi.useParams()
  // Subscribed: refetched once stale, which renews the presigned file URLs.
  const { data } = useSuspenseQuery(publicQueries.playlist(token))
  const [selected, setSelected] = useState<PlaylistItem | null>(null)

  // Once per visit, not on every refetch of the presigned URLs.
  useEffect(() => {
    track('shared_playlist_view', { playlist_name: data.playlist.name, song_count: data.items.length })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const open = (item: PlaylistItem) => {
    setSelected(item)
    track('shared_song_open', { playlist_name: data.playlist.name, song_id: item.song.id, song_title: item.song.title })
  }

  const mediaOf = (item: PlaylistItem, a: PlaylistAsset): MediaContext => ({
    source: 'shared_playlist',
    songId: item.song.id,
    songTitle: item.song.title,
    assetId: a.id,
    assetLabel: a.label,
  })

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-6 sm:px-8 sm:py-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight break-words">{data.playlist.name}</h1>
        {data.playlist.description ? (
          <p className="text-muted-foreground">{data.playlist.description}</p>
        ) : null}
      </header>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Chant par chant</h2>
        <p className="text-muted-foreground">Appuyez sur un chant pour l'écouter ou lire sa partition.</p>
        <div className="divide-y overflow-hidden rounded-xl border bg-card">
        {data.items.map((item, i) => (
          <button
            // A song can be in the playlist twice (encore).
            key={`${item.song.id}-${i}`}
            className={rowClass}
            onClick={() => open(item)}
          >
            <RowContent
              lead={<IconTile icon={Music} />}
              title={item.song.title}
              detail={[item.song.composer, item.song.key, item.song.tempo].filter(Boolean).join(' · ')}
            />
          </button>
        ))}
        {data.items.length === 0 ? (
          <p className="px-4 py-3 text-muted-foreground">Cette playlist est vide</p>
        ) : null}
        </div>
      </section>

      <SharedBundles token={token} items={data.items} />

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="flex flex-col overflow-hidden sm:max-w-2xl">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle>{selected.song.title}</DialogTitle>
                <DialogDescription>
                  {[selected.song.composer, selected.song.arranger].filter(Boolean).join(' · ') || undefined}
                </DialogDescription>
              </DialogHeader>

              {selected.song.key || selected.song.tempo ? (
                <div className="flex gap-4 text-muted-foreground">
                  {selected.song.key ? <span>Tonalité : {selected.song.key}</span> : null}
                  {selected.song.tempo ? <span>Tempo : {selected.song.tempo}</span> : null}
                </div>
              ) : null}

              <div className="min-h-0 space-y-6 overflow-y-auto">
                {recordingsFirst(selected.assets).map((a: PlaylistAsset) => (
                  <div key={a.id} className="space-y-1">
                    <p className="text-lg font-medium">
                      {a.kind === 'score' ? 'Partition' : 'Enregistrement'}
                      {a.label ? ` — ${a.label}` : ''}
                    </p>
                    {a.kind === 'score' ? (
                      <PdfViewer url={a.url} media={mediaOf(selected, a)} />
                    ) : (
                      <AudioPlayer
                        src={publicFileUrl(token, a.id)}
                        downloadUrl={a.url}
                        mimeType={a.mimeType}
                        peaks={a.peaks}
                        durationMs={a.durationMs}
                        media={mediaOf(selected, a)}
                      />
                    )}
                    <a
                      href={a.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 font-medium text-primary underline"
                      onClick={() => trackDownload(a.kind, mediaOf(selected, a))}
                    >
                      <Download className="size-5" aria-hidden />
                      Télécharger
                    </a>
                  </div>
                ))}
                {selected.assets.length === 0 ? (
                  <p className="text-muted-foreground">Aucun fichier disponible</p>
                ) : null}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
