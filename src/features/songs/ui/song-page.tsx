import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { BookOpen, FileMusic, Headphones, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { Button } from '@/shared/ui/primitives/button'
import { Input } from '@/shared/ui/primitives/input'
import { Label } from '@/shared/ui/primitives/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/shared/ui/primitives/dialog'
import { deleteSongFn } from '@/features/songs/server/songs.functions'
import { deleteAssetFn, setAssetGroupsFn } from '@/features/songs/server/assets.functions'
import { songKeys, songQueries } from '@/features/songs/ui/queries'
import { groupQueries } from '@/features/groups/ui/queries'
import { playlistKeys } from '@/features/playlists/ui/queries'
import { useIsManager } from '@/features/auth/ui/queries'
import { uploadAsset } from '@/features/songs/ui/upload-asset'
import { EditSongForm } from '@/features/songs/ui/edit-song-form'
import { PdfViewer } from '@/shared/ui/media/pdf-viewer'
import { AudioPlayer } from '@/shared/ui/media/audio-player'
import { assetFileUrl, saveAssetWaveform } from '@/features/songs/ui/asset-audio'
import { BackLink, EmptyState, IconTile, Page, PageHeader, Section } from '@/shared/ui/page'
import { ManageMenu } from '@/shared/ui/manage-menu'
import { count } from '@/shared/ui/lib/count'
import { AudienceField, audienceGroupIds, audienceOf, isAudienceComplete } from '@/features/groups/ui/audience-field'
import { useConfirm } from '@/shared/ui/confirm-dialog'
import { PLAYABLE_AUDIO_MIME_TYPES, SCORE_MIME_TYPES, guessAssetKind } from '@/features/songs/domain/song'
import { getRouteApi } from '@tanstack/react-router'

const routeApi = getRouteApi('/_authed/songs/$songId')

type AssetWithGroups = {
  id: string
  kind: string
  label: string | null
  status: string
  url: string | null
  mimeType: string
  peaks: Array<number> | null
  durationMs: number | null
  groups: Array<{ id: string; name: string }>
}

export function SongDetailPage() {
  const { songId } = routeApi.useParams()
  const {
    data: { song, assets },
  } = useSuspenseQuery(songQueries.detail(songId))
  const { data: allGroups } = useSuspenseQuery(groupQueries.options())
  const isManager = useIsManager()
  const navigate = routeApi.useNavigate()
  const queryClient = useQueryClient()
  const deleteSong = useMutation({
    mutationFn: () => deleteSongFn({ data: { songId } }),
    meta: { errorMessage: 'Suppression impossible' },
    onSuccess: async () => {
      await navigate({ to: '/songs' })
      // Removed songs disappear from lists and playlists.
      queryClient.removeQueries({ queryKey: songKeys.detail(songId) })
      await queryClient.invalidateQueries({ queryKey: songKeys.lists() })
      await queryClient.invalidateQueries({ queryKey: playlistKeys.all })
    },
  })
  const confirm = useConfirm()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)

  const details = [
    [song.composer, song.arranger ? `arr. ${song.arranger}` : null].filter(Boolean).join(' · '),
    [song.key ? `Tonalité : ${song.key}` : null, song.tempo ? `Tempo : ${song.tempo}` : null].filter(Boolean).join(' · '),
  ].filter(Boolean)

  const uploadDialog = isManager ? (
    <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          Ajouter un fichier
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajouter un fichier</DialogTitle>
          <DialogDescription>Une partition (PDF) ou un enregistrement (MP3…)</DialogDescription>
        </DialogHeader>
        <UploadForm songId={song.id} allGroups={allGroups} onUploaded={() => setUploadOpen(false)} />
      </DialogContent>
    </Dialog>
  ) : null

  return (
    <Page>
      <PageHeader
        back={<BackLink to="/songs">Tous les chants</BackLink>}
        title={song.title}
        description={details.length > 0 ? details.map((d) => <p key={d}>{d}</p>) : null}
        action={
          isManager ? (
            <ManageMenu
              name={song.title}
              actions={[
                { label: 'Modifier le chant', icon: Pencil, onSelect: () => setEditOpen(true) },
                {
                  label: 'Supprimer le chant',
                  icon: Trash2,
                  destructive: true,
                  onSelect: async () => {
                    const ok = await confirm({
                      title: 'Supprimer ce chant ?',
                      description: `« ${song.title} » et tous ses fichiers seront supprimés définitivement.`,
                      confirmLabel: 'Supprimer',
                    })
                    if (!ok) return
                    deleteSong.mutate()
                  },
                },
              ]}
            />
          ) : null
        }
      />
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier le chant</DialogTitle>
          </DialogHeader>
          <EditSongForm song={song} onSaved={() => setEditOpen(false)} />
        </DialogContent>
      </Dialog>

      {assets.length === 0 ? (
        <EmptyState icon={FileMusic} title="Aucun fichier pour l'instant" action={uploadDialog}>
          {isManager
            ? 'Ajoutez la partition en PDF, ou un enregistrement pour répéter.'
            : 'La partition et les enregistrements apparaîtront ici.'}
        </EmptyState>
      ) : (
        <Section title="Partitions et enregistrements" description={count(assets.length, 'fichier')} action={uploadDialog}>
          <ul aria-label="Fichiers" className="divide-y border-t">
            {assets.map((a) => (
              <AssetRow
                key={a.id}
                asset={a as AssetWithGroups}
                songId={song.id}
                songTitle={song.title}
                allGroups={allGroups}
                isManager={isManager}
              />
            ))}
          </ul>
        </Section>
      )}
    </Page>
  )
}

function AssetRow({
  asset,
  songId,
  songTitle,
  allGroups,
  isManager,
}: {
  asset: AssetWithGroups
  songId: string
  songTitle: string
  allGroups: Array<{ id: string; name: string }>
  isManager: boolean
}) {
  const confirm = useConfirm()
  const media = { source: 'song_page', songId, songTitle, assetId: asset.id, assetLabel: asset.label }
  const [groupsOpen, setGroupsOpen] = useState(false)
  const deleteAsset = useMutation({
    mutationFn: () => deleteAssetFn({ data: { assetId: asset.id } }),
    meta: { errorMessage: 'Suppression impossible', invalidates: [songKeys.detail(songId)] },
  })
  const kind = asset.kind === 'score' ? 'Partition' : 'Enregistrement'
  const title = asset.label || kind
  const audience = asset.groups.length === 0 ? 'Pour tout le monde' : `Pour ${asset.groups.map((g) => g.name).join(', ')}`

  return (
    <li className="space-y-3 py-4 last:pb-0">
      <div className="flex items-center gap-3 sm:gap-4">
        <IconTile icon={asset.kind === 'score' ? FileMusic : Headphones} />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-medium break-words">{title}</h3>
          <p className="text-muted-foreground">
            {asset.label ? `${kind} · ` : ''}
            {audience}
          </p>
        </div>
        {isManager ? (
          <ManageMenu
            name={title}
            actions={[
              { label: 'Choisir pour qui', icon: Users, onSelect: () => setGroupsOpen(true) },
              {
                label: 'Supprimer le fichier',
                icon: Trash2,
                destructive: true,
                onSelect: async () => {
                  const ok = await confirm({
                    title: 'Supprimer ce fichier ?',
                    description: `« ${title} » sera supprimé définitivement.`,
                    confirmLabel: 'Supprimer',
                  })
                  if (!ok) return
                  deleteAsset.mutate()
                },
              },
            ]}
          />
        ) : null}
      </div>

      {!asset.url ? (
        <p className="text-muted-foreground">Ce fichier n'est pas encore disponible.</p>
      ) : asset.kind === 'score' ? (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline">
              <BookOpen aria-hidden />
              Lire la partition
            </Button>
          </DialogTrigger>
          <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-2xl">
            <DialogHeader className="shrink-0">
              <DialogTitle>{title}</DialogTitle>
            </DialogHeader>
            <PdfViewer url={asset.url} media={media} />
          </DialogContent>
        </Dialog>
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
      )}

      <Dialog open={groupsOpen} onOpenChange={setGroupsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pour qui est ce fichier ?</DialogTitle>
            <DialogDescription>{title}</DialogDescription>
          </DialogHeader>
          {/* Mounted on open: always starts from the stored groups. */}
          <AssetGroupsForm asset={asset} songId={songId} allGroups={allGroups} onSaved={() => setGroupsOpen(false)} />
        </DialogContent>
      </Dialog>
    </li>
  )
}

const FILE_EVERYONE_HINT = 'Le fichier apparaît dans tous les liens de partage.'
const FILE_LIMITED_HINT = 'Il apparaît dans les liens de ces groupes, et dans ceux qui partagent tout.'

function AssetGroupsForm({
  asset,
  songId,
  allGroups,
  onSaved,
}: {
  asset: AssetWithGroups
  songId: string
  allGroups: Array<{ id: string; name: string }>
  onSaved: () => void
}) {
  const [audience, setAudience] = useState(() => audienceOf(asset.groups))
  const setGroups = useMutation({
    mutationFn: (groupIds: Array<string>) => setAssetGroupsFn({ data: { assetId: asset.id, groupIds } }),
    meta: { errorMessage: 'Enregistrement impossible', invalidates: [songKeys.detail(songId)] },
    onSuccess: onSaved,
  })

  if (allGroups.length === 0) {
    return (
      <p className="text-muted-foreground">
        Ce fichier est pour tout le monde. Pour le réserver à un pupitre, créez d'abord un groupe dans la rubrique
        « Groupes ».
      </p>
    )
  }
  return (
    <div className="space-y-4">
      <AudienceField
        allGroups={allGroups}
        value={audience}
        onChange={setAudience}
        everyoneHint={FILE_EVERYONE_HINT}
        limitedHint={FILE_LIMITED_HINT}
      />
      <Button
        className="w-full"
        disabled={setGroups.isPending || !isAudienceComplete(audience)}
        onClick={() => setGroups.mutate(audienceGroupIds(audience))}
      >
        {setGroups.isPending ? 'Enregistrement…' : 'Enregistrer'}
      </Button>
    </div>
  )
}

function filenameWithoutExtension(filename: string) {
  return filename.replace(/\.[^./]+$/, '')
}

const PLAYABLE_AUDIO = new Set<string>(PLAYABLE_AUDIO_MIME_TYPES)

const FILE_ACCEPT = [...PLAYABLE_AUDIO_MIME_TYPES, ...SCORE_MIME_TYPES].join(',')

function UploadForm({
  songId,
  allGroups,
  onUploaded,
}: {
  songId: string
  allGroups: Array<{ id: string; name: string }>
  onUploaded: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [label, setLabel] = useState('')
  const [labelTouched, setLabelTouched] = useState(false)
  const [audience, setAudience] = useState(audienceOf)
  const [error, setError] = useState<string | null>(null)
  const upload = useMutation({
    mutationFn: uploadAsset,
    meta: { invalidates: [songKeys.detail(songId)] },
    onSuccess: () => {
      setFile(null)
      setLabel('')
      setLabelTouched(false)
      setAudience(audienceOf())
      onUploaded()
    },
    onError: () => setError("Échec de l'envoi"),
  })

  const kind = file ? guessAssetKind(file.type) : null

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!file) {
      setError('Choisissez un fichier')
      return
    }
    setError(null)
    upload.mutate({ songId, file, label: label || null, groupIds: audienceGroupIds(audience) })
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-1">
        <Label htmlFor="file">Fichier</Label>
        <input
          id="file"
          type="file"
          accept={FILE_ACCEPT}
          onChange={(e) => {
            const picked = e.target.files?.[0] ?? null
            if (picked && guessAssetKind(picked.type) === 'score' && picked.type !== 'application/pdf') {
              setError('Seuls les PDF et les fichiers audio sont acceptés')
              setFile(null)
              e.target.value = ''
              return
            }
            if (picked && guessAssetKind(picked.type) === 'audio' && !PLAYABLE_AUDIO.has(picked.type)) {
              setError("Ce format audio ne peut pas être écouté dans un navigateur (essayez MP3, WAV, OGG…)")
              setFile(null)
              e.target.value = ''
              return
            }
            setError(null)
            setFile(picked)
            if (picked && !labelTouched) setLabel(filenameWithoutExtension(picked.name))
          }}
          className="block w-full cursor-pointer rounded-lg border border-dashed border-input p-3 text-base file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-lg file:border-0 file:bg-secondary file:px-4 file:font-medium file:text-secondary-foreground"
        />
        {kind ? (
          <p className="text-muted-foreground">
            {kind === 'score' ? 'Partition choisie' : 'Enregistrement choisi'}
          </p>
        ) : null}
      </div>
      <div className="space-y-1">
        <Label htmlFor="label">Nom affiché (facultatif)</Label>
        <Input
          id="label"
          value={label}
          placeholder="Basse 2"
          onChange={(e) => {
            setLabelTouched(true)
            setLabel(e.target.value)
          }}
        />
      </div>

      <AudienceField
        allGroups={allGroups}
        value={audience}
        onChange={setAudience}
        everyoneHint={FILE_EVERYONE_HINT}
        limitedHint={FILE_LIMITED_HINT}
      />

      {error ? <p className="text-destructive">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={upload.isPending || !file || !isAudienceComplete(audience)}>
        {upload.isPending ? 'Envoi…' : 'Ajouter ce fichier'}
      </Button>
    </form>
  )
}
