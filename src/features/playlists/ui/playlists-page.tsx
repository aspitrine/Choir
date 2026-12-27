import { getRouteApi } from '@tanstack/react-router'
import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ListMusic, Plus } from 'lucide-react'
import { Button } from '@/shared/ui/primitives/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/shared/ui/primitives/dialog'
import { SortSelect } from '@/shared/ui/list-controls'
import { EmptyState, Page, PageHeader } from '@/shared/ui/page'
import { useAppForm } from '@/shared/ui/form/form'
import { PlaylistForm } from '@/features/playlists/domain/playlist'
import { createPlaylistFn } from '@/features/playlists/server/playlists.functions'
import { playlistKeys, playlistQueries } from '@/features/playlists/ui/queries'
import { PlaylistRows } from '@/features/playlists/ui/playlist-rows'
import { useIsManager } from '@/features/auth/ui/queries'

const routeApi = getRouteApi('/_authed/playlists/')

export function PlaylistsPage() {
  const deps = routeApi.useLoaderDeps()
  const { data: playlists } = useSuspenseQuery(playlistQueries.list(deps))
  const { data: upcoming } = useSuspenseQuery(playlistQueries.upcoming())
  const navigate = routeApi.useNavigate()
  const isManager = useIsManager()
  const [open, setOpen] = useState(false)
  const nextDates = new Map(upcoming.map((u) => [u.playlist.id, u.nextEventDate]))

  const isEmpty = playlists.length === 0
  const createDialog = isManager ? (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          Créer une playlist
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Créer une playlist</DialogTitle>
          <DialogDescription>Donnez-lui le nom de la répétition ou du concert.</DialogDescription>
        </DialogHeader>
        <CreatePlaylistDialogForm
          onCreated={(playlistId) => navigate({ to: '/playlists/$playlistId', params: { playlistId } })}
        />
      </DialogContent>
    </Dialog>
  ) : null

  return (
    <Page>
      <PageHeader
        title="Playlists"
        description="Une playlist rassemble les chants d'une répétition ou d'un concert."
        action={isEmpty ? null : createDialog}
      />
      {isEmpty ? (
        <EmptyState icon={ListMusic} title="Aucune playlist pour l'instant" action={createDialog}>
          {isManager
            ? 'Créez-en une, ajoutez-y des chants, puis envoyez son lien à votre chorale.'
            : 'Les playlists apparaîtront ici dès que les responsables de la chorale en auront créé.'}
        </EmptyState>
      ) : (
        <>
          <SortSelect
            columns={[{ column: 'name', label: 'Nom' }]}
            current={{ sort: 'name', dir: deps.dir }}
            onSort={({ dir }) => navigate({ search: (prev) => ({ ...prev, dir }) })}
          />
          <PlaylistRows
            label="Playlists"
            rows={playlists.map((p) => ({ ...p, nextEventDate: nextDates.get(p.id) ?? null }))}
          />
        </>
      )}
    </Page>
  )
}

function CreatePlaylistDialogForm({ onCreated }: { onCreated: (playlistId: string) => void }) {
  const createPlaylist = useMutation({
    mutationFn: (name: string) => createPlaylistFn({ data: { name, description: null } }),
    meta: { invalidates: [playlistKeys.all] },
  })

  const form = useAppForm({
    defaultValues: { name: '' },
    validators: { onChange: PlaylistForm },
    onSubmit: async ({ value }) => {
      let playlist
      try {
        playlist = await createPlaylist.mutateAsync(value.name)
      } catch {
        return // shown inline below
      }
      onCreated(playlist.id)
    },
  })

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <form.AppField
        name="name"
        children={(field) => <field.TextField label="Nom" placeholder="Messe de Noël" autoFocus />}
      />
      {createPlaylist.isError ? <p className="text-base text-destructive">Impossible de créer la playlist</p> : null}
      <form.AppForm>
        <form.SubmitButton label="Créer cette playlist" pendingLabel="Création…" />
      </form.AppForm>
    </form>
  )
}
