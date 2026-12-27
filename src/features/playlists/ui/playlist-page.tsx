import { getRouteApi } from '@tanstack/react-router'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, CalendarPlus, Check, Copy, GripVertical, Music, Pencil, Plus, Trash2 } from 'lucide-react'
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Button } from '@/shared/ui/primitives/button'
import { Label } from '@/shared/ui/primitives/label'
import { BackLink, EmptyState, Page, PageHeader, RowContent, Section, rowClass } from '@/shared/ui/page'
import { ManageMenu } from '@/shared/ui/manage-menu'
import { cn } from '@/shared/ui/lib/utils'
import { count } from '@/shared/ui/lib/count'
import { DuplicatePlaylistDialog } from '@/features/playlists/ui/duplicate-playlist-dialog'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/shared/ui/primitives/dialog'
import { Input } from '@/shared/ui/primitives/input'
import { deletePlaylistFn, updatePlaylistFn, addSongToPlaylistFn, removePlaylistItemFn, reorderPlaylistFn, addEventDateFn, removeEventDateFn } from '@/features/playlists/server/playlists.functions'
import { playlistKeys, playlistQueries } from '@/features/playlists/ui/queries'
import { groupQueries } from '@/features/groups/ui/queries'
import { useIsManager } from '@/features/auth/ui/queries'
import { useConfirm } from '@/shared/ui/confirm-dialog'
import { formatEventDate } from '@/shared/ui/lib/dates'
import { ShareLinksCard } from '@/features/sharing/ui/share-links-card'
import type { EditableSong } from '@/features/songs/ui/edit-song-form'
import { SongDetailsDialog } from '@/features/songs/ui/song-details-dialog'
import { SongPicker } from '@/features/songs/ui/song-picker'
import { useAppForm } from '@/shared/ui/form/form'
import { PlaylistDetailsForm } from '@/features/playlists/domain/playlist'

const routeApi = getRouteApi('/_authed/playlists/$playlistId')

export function PlaylistDetailPage() {
  const { playlistId } = routeApi.useParams()
  const {
    data: { playlist, items, eventDates },
  } = useSuspenseQuery(playlistQueries.detail(playlistId))
  const { data: shareLinks } = useSuspenseQuery(playlistQueries.shareLinks(playlistId))
  const { data: allGroups } = useSuspenseQuery(groupQueries.options())
  const isManager = useIsManager()
  const navigate = routeApi.useNavigate()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const deletePlaylist = useMutation({
    mutationFn: () => deletePlaylistFn({ data: { playlistId } }),
    meta: { errorMessage: 'Suppression impossible' },
    onSuccess: async () => {
      await navigate({ to: '/playlists' })
      queryClient.removeQueries({ queryKey: playlistKeys.detail(playlistId) })
      await queryClient.invalidateQueries({ queryKey: playlistKeys.all })
    },
  })

  const [editOpen, setEditOpen] = useState(false)
  const [copyOpen, setCopyOpen] = useState(false)

  const songIdsInPlaylist = new Set(items.map((i) => i.song.id))

  return (
    <Page>
      <PageHeader
        back={<BackLink to="/playlists">Toutes les playlists</BackLink>}
        title={playlist.name}
        description={playlist.description}
        action={
          isManager ? (
            <ManageMenu
              name={playlist.name}
              actions={[
                { label: 'Modifier le nom', icon: Pencil, onSelect: () => setEditOpen(true) },
                { label: 'Faire une copie', icon: Copy, onSelect: () => setCopyOpen(true) },
                {
                  label: 'Supprimer la playlist',
                  icon: Trash2,
                  destructive: true,
                  onSelect: async () => {
                    const ok = await confirm({
                      title: 'Supprimer cette playlist ?',
                      description: `« ${playlist.name} » et ses liens de partage seront supprimés définitivement. Les chants restent dans votre répertoire.`,
                      confirmLabel: 'Supprimer',
                    })
                    if (!ok) return
                    deletePlaylist.mutate()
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
            <DialogTitle>Modifier la playlist</DialogTitle>
          </DialogHeader>
          <EditPlaylistForm playlist={playlist} onSaved={() => setEditOpen(false)} />
        </DialogContent>
      </Dialog>
      <DuplicatePlaylistDialog playlist={playlist} open={copyOpen} onOpenChange={setCopyOpen} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <SongList playlistId={playlist.id} items={items} excludeSongIds={songIdsInPlaylist} isManager={isManager} />
        <div className="space-y-6">
          <EventDatesCard playlistId={playlist.id} eventDates={eventDates} isManager={isManager} />
          <ShareLinksCard playlistId={playlist.id} shareLinks={shareLinks} allGroups={allGroups} isManager={isManager} />
        </div>
      </div>
    </Page>
  )
}

function EditPlaylistForm({
  playlist,
  onSaved,
}: {
  playlist: { id: string; name: string; description: string | null }
  onSaved: () => void
}) {
  const updatePlaylist = useMutation({
    mutationFn: (value: { name: string; description: string }) =>
      updatePlaylistFn({
        data: { playlistId: playlist.id, name: value.name, description: value.description.trim() || null },
      }),
    // The name also shows on the list, the dashboard and share pages.
    meta: { invalidates: [playlistKeys.all] },
  })

  const form = useAppForm({
    defaultValues: { name: playlist.name, description: playlist.description ?? '' },
    validators: { onChange: PlaylistDetailsForm },
    onSubmit: async ({ value }) => {
      try {
        await updatePlaylist.mutateAsync(value)
      } catch {
        return // shown inline below
      }
      onSaved()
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
      <form.AppField name="name" children={(field) => <field.TextField label="Nom" autoFocus />} />
      <form.AppField
        name="description"
        children={(field) => <field.TextField label="Description (facultatif)" placeholder="Messe de minuit" />}
      />
      {updatePlaylist.isError ? <p className="text-base text-destructive">Impossible de modifier la playlist</p> : null}
      <form.AppForm>
        <form.SubmitButton label="Enregistrer" pendingLabel="Enregistrement…" />
      </form.AppForm>
    </form>
  )
}

const songListClass = '-mx-4 divide-y border-y sm:-mx-5'

function SongList({
  playlistId,
  items,
  excludeSongIds,
  isManager,
}: {
  playlistId: string
  items: Array<{
    itemId: string
    position: number
    song: EditableSong
  }>
  excludeSongIds: Set<string>
  isManager: boolean
}) {
  const confirm = useConfirm()
  // dnd-kit otherwise numbers its aria ids with a module counter, which differs
  // between the SSR render and hydration.
  const dndId = useId()
  const [addOpen, setAddOpen] = useState(false)
  const [organizing, setOrganizing] = useState(false)
  const queryClient = useQueryClient()
  const detailKey = playlistQueries.detail(playlistId).queryKey
  // Ordering, membership and dates also drive the dashboard and share pages.
  const invalidates = [playlistKeys.all]

  const reorder = useMutation({
    mutationFn: (itemIdsInOrder: Array<string>) => reorderPlaylistFn({ data: { playlistId, itemIdsInOrder } }),
    // Optimistic: the dropped row stays where it was dropped while saving.
    onMutate: async (itemIdsInOrder) => {
      await queryClient.cancelQueries({ queryKey: detailKey })
      const previous = queryClient.getQueryData(detailKey)
      queryClient.setQueryData(detailKey, (old) =>
        old
          ? {
              ...old,
              items: itemIdsInOrder.flatMap((id, position) => {
                const item = old.items.find((i) => i.itemId === id)
                return item ? [{ ...item, position }] : []
              }),
            }
          : old,
      )
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(detailKey, context.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: playlistKeys.all }),
    meta: { errorMessage: "L'ordre n'a pas pu être enregistré, la playlist a été rechargée" },
  })
  const addSong = useMutation({
    mutationFn: (songId: string) => addSongToPlaylistFn({ data: { playlistId, songId } }),
    meta: { errorMessage: 'Ajout impossible', invalidates },
  })
  const removeItem = useMutation({
    mutationFn: (itemId: string) => removePlaylistItemFn({ data: { playlistId, itemId } }),
    meta: { errorMessage: 'Retrait impossible', invalidates },
  })
  const order = items.map((i) => i.itemId)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = order.indexOf(String(active.id))
    const newIndex = order.indexOf(String(over.id))
    reorder.mutate(arrayMove(order, oldIndex, newIndex))
  }

  const addDialog = isManager ? (
    <Dialog open={addOpen} onOpenChange={setAddOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          Ajouter un chant
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Ajouter un chant</DialogTitle>
          <DialogDescription>Ajoutez autant de chants que vous voulez, puis fermez cette fenêtre.</DialogDescription>
        </DialogHeader>
        <SongPicker
          excludeSongIds={excludeSongIds}
          onAdd={(songId) => addSong.mutateAsync(songId).then(() => undefined, () => undefined)}
        />
        <Button variant="outline" onClick={() => setAddOpen(false)}>
          Terminé
        </Button>
      </DialogContent>
    </Dialog>
  ) : null

  if (items.length === 0) {
    return (
      <EmptyState icon={Music} title="Aucun chant pour l'instant" action={addDialog}>
        {isManager ? 'Choisissez les chants à travailler ou à chanter ce jour-là.' : null}
      </EmptyState>
    )
  }

  return (
    <Section
      title={count(items.length, 'chant')}
      action={
        isManager ? (
          // Same place and size in both modes: the button that starts organizing also ends it.
          <Button
            variant={organizing ? 'default' : 'outline'}
            className="min-w-36"
            onClick={() => setOrganizing(!organizing)}
          >
            {organizing ? <Check aria-hidden /> : <ArrowUpDown aria-hidden />}
            {organizing ? 'Terminé' : 'Organiser'}
          </Button>
        ) : null
      }
    >
      {organizing ? (
        <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={order} strategy={verticalListSortingStrategy}>
            <ol className={songListClass} aria-label="Chants à organiser">
              {items.map((item, i) => (
                <OrganizeSongRow
                  key={item.itemId}
                  itemId={item.itemId}
                  song={item.song}
                  onMoveUp={i > 0 ? () => reorder.mutate(arrayMove(order, i, i - 1)) : undefined}
                  onMoveDown={i < items.length - 1 ? () => reorder.mutate(arrayMove(order, i, i + 1)) : undefined}
                  onRemove={async () => {
                    const ok = await confirm({
                      title: 'Retirer ce chant ?',
                      description: `« ${item.song.title} » sera retiré de cette playlist. Il reste dans votre répertoire.`,
                      confirmLabel: 'Retirer',
                    })
                    if (!ok) return
                    removeItem.mutate(item.itemId)
                  }}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      ) : (
        <ol className={songListClass} aria-label="Chants de la playlist">
          {items.map((item, i) => (
            <li key={item.itemId}>
              <SongDetailsDialog
                songId={item.song.id}
                trigger={
                  <button type="button" className={rowClass}>
                    <RowContent
                      lead={
                        <span
                          aria-hidden
                          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground"
                        >
                          {i + 1}
                        </span>
                      }
                      title={item.song.title}
                      detail={item.song.composer}
                    />
                  </button>
                }
              />
            </li>
          ))}
        </ol>
      )}
      {addDialog}
    </Section>
  )
}

/**
 * Same line as when not organizing, so nothing moves on screen: the handle takes the
 * place of the number, and the buttons lie over the end of the line.
 */
function OrganizeSongRow({
  itemId,
  song,
  onMoveUp,
  onMoveDown,
  onRemove,
}: {
  itemId: string
  song: { title: string; composer: string | null }
  onMoveUp?: () => void
  onMoveDown?: () => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: itemId })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn('relative bg-card', isDragging && 'z-10 shadow-lg')}
    >
      <div className={cn(rowClass, 'hover:bg-transparent')}>
        <RowContent
          lead={
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="relative flex size-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-full bg-secondary text-secondary-foreground outline-none after:absolute after:-inset-1 focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
              aria-label={`Réordonner ${song.title}`}
              title="Glisser pour déplacer"
            >
              <GripVertical className="size-5" aria-hidden />
            </button>
          }
          title={song.title}
          detail={song.composer}
          arrow={false}
        />
      </div>
      <div className="absolute inset-y-0 right-0 flex items-center gap-1 bg-card pr-4 pl-1 before:absolute before:inset-y-0 before:right-full before:w-6 before:bg-linear-to-r before:from-transparent before:to-card">
        <Button
          variant="outline"
          size="icon"
          disabled={!onMoveUp}
          onClick={onMoveUp}
          aria-label={`Monter ${song.title}`}
          title="Monter"
        >
          <ArrowUp aria-hidden />
        </Button>
        <Button
          variant="outline"
          size="icon"
          disabled={!onMoveDown}
          onClick={onMoveDown}
          aria-label={`Descendre ${song.title}`}
          title="Descendre"
        >
          <ArrowDown aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-destructive hover:text-destructive"
          onClick={onRemove}
          aria-label={`Retirer ${song.title}`}
          title="Retirer de la playlist"
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
    </li>
  )
}

function EventDatesCard({
  playlistId,
  eventDates,
  isManager,
}: {
  playlistId: string
  eventDates: Array<{ id: string; eventDate: string | Date }>
  isManager: boolean
}) {
  const confirm = useConfirm()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const invalidates = [playlistKeys.all]
  const addDate = useMutation({
    mutationFn: (eventDate: string) => addEventDateFn({ data: { playlistId, eventDate } }),
    meta: { errorMessage: 'Ajout de la date impossible', invalidates },
    onSuccess: () => {
      setValue('')
      setOpen(false)
    },
  })
  const removeDate = useMutation({
    mutationFn: (eventDateId: string) => removeEventDateFn({ data: { playlistId, eventDateId } }),
    meta: { errorMessage: 'Suppression impossible', invalidates },
  })

  return (
    <Section
      title="Dates"
      description="Répétitions et concerts où ces chants sont prévus."
    >
      {eventDates.length === 0 ? (
        <p className="text-muted-foreground">Aucune date planifiée</p>
      ) : (
        <ul className="divide-y border-y">
          {eventDates.map((d) => (
            <li key={d.id} className="flex min-h-14 items-center justify-between gap-3 py-1">
              <span>{formatEventDate(d.eventDate)}</span>
              {isManager ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  aria-label={`Supprimer la date du ${formatEventDate(d.eventDate)}`}
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Supprimer cette date ?',
                      description: formatEventDate(d.eventDate),
                      confirmLabel: 'Supprimer',
                    })
                    if (!ok) return
                    removeDate.mutate(d.id)
                  }}
                >
                  Supprimer
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {isManager ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              <CalendarPlus aria-hidden />
              Ajouter une date
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Ajouter une date</DialogTitle>
              <DialogDescription>La playlist s'affichera sur l'accueil jusqu'à ce jour-là.</DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (value) addDate.mutate(new Date(value).toISOString())
              }}
            >
              <div className="space-y-1">
                <Label htmlFor="event-date">Jour et heure</Label>
                <Input
                  id="event-date"
                  type="datetime-local"
                  required
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={addDate.isPending || !value}>
                {addDate.isPending ? 'Ajout…' : 'Ajouter cette date'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}
    </Section>
  )
}
