import { useNavigate } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/primitives/dialog'
import { useAppForm } from '@/shared/ui/form/form'
import { PlaylistForm } from '@/features/playlists/domain/playlist'
import { duplicatePlaylistFn } from '@/features/playlists/server/playlists.functions'
import { playlistKeys } from '@/features/playlists/ui/queries'

/** Copies the songs and their order into a new playlist, e.g. to prepare next year's event from this one. */
export function DuplicatePlaylistDialog({
  playlist,
  open,
  onOpenChange,
}: {
  playlist: { id: string; name: string }
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Faire une copie de la playlist</DialogTitle>
          <DialogDescription>
            Les chants de « {playlist.name} » sont copiés dans le même ordre. Les dates et les liens de partage ne
            sont pas copiés.
          </DialogDescription>
        </DialogHeader>
        <DuplicatePlaylistForm playlist={playlist} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function DuplicatePlaylistForm({ playlist, onDone }: { playlist: { id: string; name: string }; onDone: () => void }) {
  const navigate = useNavigate()
  const duplicate = useMutation({
    mutationFn: (name: string) => duplicatePlaylistFn({ data: { playlistId: playlist.id, name } }),
    meta: { invalidates: [playlistKeys.all] },
  })

  const form = useAppForm({
    defaultValues: { name: `${playlist.name} (copie)` },
    validators: { onChange: PlaylistForm },
    onSubmit: async ({ value }) => {
      let copy
      try {
        copy = await duplicate.mutateAsync(value.name)
      } catch {
        return // shown inline below
      }
      onDone()
      await navigate({ to: '/playlists/$playlistId', params: { playlistId: copy.id } })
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
        children={(field) => <field.TextField label="Nom de la nouvelle playlist" autoFocus />}
      />
      {duplicate.isError ? <p className="text-base text-destructive">Impossible de copier la playlist</p> : null}
      <form.AppForm>
        <form.SubmitButton label="Faire une copie" pendingLabel="Copie…" />
      </form.AppForm>
    </form>
  )
}
