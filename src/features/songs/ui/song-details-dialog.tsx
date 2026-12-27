import { useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/shared/ui/primitives/dialog'
import { Button } from '@/shared/ui/primitives/button'
import { recordingsFirst } from '@/features/songs/domain/asset'
import { songQueries } from '@/features/songs/ui/queries'
import { PdfViewer } from '@/shared/ui/media/pdf-viewer'
import { AudioPlayer } from '@/shared/ui/media/audio-player'
import { assetFileUrl, saveAssetWaveform } from '@/features/songs/ui/asset-audio'
import type { MediaContext } from '@/shared/ui/media/media-analytics'

/** Listen to and read a song without leaving the page. `trigger` is the button that opens it. */
export function SongDetailsDialog({ songId, trigger }: { songId: string; trigger: ReactNode }) {
  const [open, setOpen] = useState(false)
  // Only fetched once the dialog is opened; shared with the song page cache.
  const { data } = useQuery({ ...songQueries.detail(songId), enabled: open })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="flex flex-col overflow-hidden sm:max-w-2xl">
        {!data ? (
          <p className="text-base text-muted-foreground">Chargement…</p>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{data.song.title}</DialogTitle>
              <DialogDescription>
                {[data.song.composer, data.song.arranger].filter(Boolean).join(' · ') || undefined}
              </DialogDescription>
            </DialogHeader>
            {data.song.key || data.song.tempo ? (
              <div className="flex gap-4 text-base text-muted-foreground">
                {data.song.key ? <span>Tonalité : {data.song.key}</span> : null}
                {data.song.tempo ? <span>Tempo : {data.song.tempo}</span> : null}
              </div>
            ) : null}
            <div className="min-h-0 space-y-6 overflow-y-auto">
              {recordingsFirst(data.assets).map((a) => (
                <div key={a.id} className="space-y-1">
                  <p className="text-base font-medium">
                    {a.kind === 'score' ? 'Partition' : 'Enregistrement'}
                    {a.label ? ` — ${a.label}` : ''}
                  </p>
                  {a.url ? (
                    <AssetPreview
                      asset={{ ...a, url: a.url }}
                      media={{ source: 'song_details', songId, songTitle: data.song.title, assetId: a.id, assetLabel: a.label }}
                    />
                  ) : (
                    <p className="text-base text-muted-foreground">Fichier en cours de traitement</p>
                  )}
                </div>
              ))}
              {data.assets.length === 0 ? (
                <p className="text-base text-muted-foreground">Aucun fichier pour l'instant</p>
              ) : null}
            </div>
            <Button variant="outline" asChild>
              <Link to="/songs/$songId" params={{ songId }}>
                Ouvrir la page du chant
              </Link>
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

type PreviewedAsset = {
  id: string
  kind: 'score' | 'audio'
  url: string
  mimeType: string
  peaks: Array<number> | null
  durationMs: number | null
}

function AssetPreview({ asset, media }: { asset: PreviewedAsset; media: MediaContext }) {
  return asset.kind === 'score' ? (
    <PdfViewer url={asset.url} media={media} />
  ) : (
    <AudioPlayer
      src={assetFileUrl(asset.id)}
      downloadUrl={asset.url}
      mimeType={asset.mimeType}
      peaks={asset.peaks}
      durationMs={asset.durationMs}
      media={media}
      saveWaveform={saveAssetWaveform(asset.id)}
    />
  )
}
