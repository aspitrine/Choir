import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { Sort } from '@/shared/domain/sorting'
import { DEFAULT_SONG_SORT, type SongSortColumn } from '@/features/songs/domain/song'
import { Button } from '@/shared/ui/primitives/button'
import { SearchInput, SortSelect } from '@/shared/ui/list-controls'
import { List } from '@/shared/ui/page'
import { TablePager } from '@/shared/ui/table-pager'
import { songQueries } from '@/features/songs/ui/queries'
import { useSearchPaging } from '@/shared/ui/hooks/use-search-paging'

export const SONG_SORT_COLUMNS: ReadonlyArray<{ column: SongSortColumn; label: string }> = [
  { column: 'title', label: 'Titre' },
  { column: 'composer', label: 'Compositeur' },
]

/** Songs to add one by one; the list stays open so that several can be picked. */
export function SongPicker({
  excludeSongIds,
  onAdd,
}: {
  excludeSongIds: Set<string>
  onAdd: (songId: string) => Promise<void>
}) {
  const { searchInput, setSearchInput, params, setPage } = useSearchPaging()
  const page = params.page
  const [sorting, setSorting] = useState(DEFAULT_SONG_SORT)
  const sortBy = (sort: Sort<SongSortColumn>) => {
    setSorting(sort)
    setPage(() => 1)
  }
  const { data: result } = useQuery(songQueries.list({ ...params, ...sorting }))
  const [addingId, setAddingId] = useState<string | null>(null)

  const rows = (result?.rows ?? []).filter((s) => !excludeSongIds.has(s.id))
  const totalPages = Math.max(1, Math.ceil((result?.total ?? 0) / (result?.pageSize ?? 1)))

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput
          value={searchInput}
          placeholder="Rechercher un titre ou compositeur…"
          onChange={setSearchInput}
          autoFocus
        />
        <SortSelect columns={SONG_SORT_COLUMNS} current={sorting} onSort={sortBy} />
      </div>
      {rows.length > 0 ? (
        <List label="Chants à ajouter">
          {rows.map((song) => (
            <li key={song.id} className="flex min-h-16 items-center gap-3 px-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block font-medium break-words">{song.title}</span>
                {song.composer ? <span className="block text-muted-foreground">{song.composer}</span> : null}
              </span>
              <Button
                variant="outline"
                aria-label={`Ajouter ${song.title}`}
                disabled={addingId !== null}
                onClick={async () => {
                  setAddingId(song.id)
                  await onAdd(song.id)
                  setAddingId(null)
                }}
              >
                <Plus aria-hidden />
                {addingId === song.id ? 'Ajout…' : 'Ajouter'}
              </Button>
            </li>
          ))}
        </List>
      ) : result ? (
        <p className="py-4 text-center text-muted-foreground">
          {result.total > 0
            ? 'Tous ces chants sont déjà dans la playlist'
            : params.q
              ? 'Aucun chant trouvé'
              : "Votre répertoire est vide : ajoutez d'abord un chant dans la rubrique « Chants »"}
        </p>
      ) : null}
      <TablePager page={page} totalPages={totalPages} onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
    </div>
  )
}
