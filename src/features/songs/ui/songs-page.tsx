import { Link, getRouteApi } from '@tanstack/react-router'
import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Music, Plus } from 'lucide-react'
import type { Sort } from '@/shared/domain/sorting'
import { Button } from '@/shared/ui/primitives/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/shared/ui/primitives/dialog'
import { SearchInput, SortSelect } from '@/shared/ui/list-controls'
import { EmptyState, IconTile, List, Page, PageHeader, RowContent, rowClass } from '@/shared/ui/page'
import { TablePager } from '@/shared/ui/table-pager'
import { useAppForm } from '@/shared/ui/form/form'
import { CreateSongForm, type CreateSongInput, type SongSortColumn } from '@/features/songs/domain/song'
import { createSongFn } from '@/features/songs/server/songs.functions'
import { songKeys, songQueries } from '@/features/songs/ui/queries'
import { SONG_SORT_COLUMNS } from '@/features/songs/ui/song-picker'
import { useIsManager } from '@/features/auth/ui/queries'

const routeApi = getRouteApi('/_authed/songs/')

export function SongsPage() {
  const deps = routeApi.useLoaderDeps()
  const {
    data: { rows: songs, total, page, pageSize },
  } = useSuspenseQuery(songQueries.list(deps))
  const isManager = useIsManager()
  const { q } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const [open, setOpen] = useState(false)
  const sortBy = (sort: Sort<SongSortColumn>) =>
    navigate({ search: (prev) => ({ ...prev, ...sort, page: undefined }) })
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  const [searchInput, setSearchInput] = useState(q ?? '')
  useEffect(() => setSearchInput(q ?? ''), [q])
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchInput !== (q ?? '')) {
        navigate({ search: (prev) => ({ ...prev, q: searchInput || undefined, page: undefined }) })
      }
    }, 300)
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  // One button at a time: in the header, or in the middle of an empty list.
  const isEmpty = total === 0 && !q
  const createDialog = isManager ? (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          Ajouter un chant
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajouter un chant</DialogTitle>
          <DialogDescription>
            Le titre suffit. Vous ajouterez les partitions et les enregistrements juste après.
          </DialogDescription>
        </DialogHeader>
        <CreateSongDialogForm
          onCreated={(songId) => navigate({ to: '/songs/$songId', params: { songId } })}
        />
      </DialogContent>
    </Dialog>
  ) : null

  return (
    <Page>
      <PageHeader
        title="Chants"
        description="Choisissez un chant pour l'écouter ou lire sa partition."
        action={isEmpty ? null : createDialog}
      />

      {isEmpty ? (
        <EmptyState icon={Music} title="Aucun chant pour l'instant" action={createDialog}>
          {isManager
            ? 'Commencez par ajouter un premier chant de votre répertoire.'
            : 'Les chants apparaîtront ici dès que les responsables de la chorale en auront ajouté.'}
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <SearchInput
              value={searchInput}
              placeholder="Rechercher un titre ou compositeur…"
              onChange={setSearchInput}
            />
            <SortSelect columns={SONG_SORT_COLUMNS} current={deps} onSort={sortBy} />
          </div>
          {songs.length === 0 ? (
            <EmptyState icon={Music} title="Aucun chant trouvé">
              Vérifiez l'orthographe, ou essayez avec un seul mot.
            </EmptyState>
          ) : (
            <List label="Chants">
              {songs.map((song) => (
                <li key={song.id}>
                  <Link to="/songs/$songId" params={{ songId: song.id }} className={rowClass}>
                    <RowContent lead={<IconTile icon={Music} />} title={song.title} detail={song.composer} />
                  </Link>
                </li>
              ))}
            </List>
          )}
          <TablePager
            page={page}
            totalPages={totalPages}
            onPrev={() => navigate({ search: (prev) => ({ ...prev, page: page - 1 }) })}
            onNext={() => navigate({ search: (prev) => ({ ...prev, page: page + 1 }) })}
          />
        </>
      )}
    </Page>
  )
}

function CreateSongDialogForm({ onCreated }: { onCreated: (songId: string) => void }) {
  const createSong = useMutation({
    mutationFn: (data: CreateSongInput) => createSongFn({ data }),
    meta: { invalidates: [songKeys.all] },
  })

  const form = useAppForm({
    defaultValues: {
      title: '',
      composer: '',
      arranger: '',
      key: '',
      tempo: '',
    },
    validators: { onChange: CreateSongForm },
    onSubmit: async ({ value }) => {
      let song
      try {
        song = await createSong.mutateAsync({
          title: value.title,
          composer: value.composer || null,
          arranger: value.arranger || null,
          key: value.key || null,
          tempo: value.tempo || null,
          notes: null,
        })
      } catch {
        return // shown inline below
      }
      onCreated(song.id)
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
        name="title"
        children={(field) => <field.TextField label="Titre" placeholder="Amazing Grace" autoFocus />}
      />
      <form.AppField name="composer" children={(field) => <field.TextField label="Compositeur (facultatif)" />} />
      <details>
        <summary className="min-h-11 cursor-pointer py-2 font-medium text-primary">Ajouter plus de détails</summary>
        <div className="space-y-3 pt-1">
          <form.AppField name="arranger" children={(field) => <field.TextField label="Arrangeur" />} />
          <div className="grid grid-cols-2 gap-3">
            <form.AppField name="key" children={(field) => <field.TextField label="Tonalité" placeholder="Ré majeur" />} />
            <form.AppField name="tempo" children={(field) => <field.TextField label="Tempo" placeholder="90 BPM" />} />
          </div>
        </div>
      </details>
      {createSong.isError ? <p className="text-base text-destructive">Impossible de créer le chant</p> : null}
      <form.AppForm>
        <form.SubmitButton label="Ajouter ce chant" pendingLabel="Ajout…" />
      </form.AppForm>
    </form>
  )
}
