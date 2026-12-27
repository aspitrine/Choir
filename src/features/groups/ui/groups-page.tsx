import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Plus, Tag } from 'lucide-react'
import type { Sort } from '@/shared/domain/sorting'
import { Button } from '@/shared/ui/primitives/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/shared/ui/primitives/dialog'
import { SearchInput, SortSelect } from '@/shared/ui/list-controls'
import { EmptyState, IconTile, List, Page, PageHeader } from '@/shared/ui/page'
import { TablePager } from '@/shared/ui/table-pager'
import { useAppForm } from '@/shared/ui/form/form'
import { CreateGroupForm } from '@/features/groups/domain/group'
import { createGroupFn, deleteGroupFn } from '@/features/groups/server/groups.functions'
import { groupKeys, groupQueries } from '@/features/groups/ui/queries'
import { songKeys } from '@/features/songs/ui/queries'
import { playlistKeys } from '@/features/playlists/ui/queries'
import { memberKeys } from '@/features/members/ui/queries'
import { useIsManager } from '@/features/auth/ui/queries'
import { useConfirm } from '@/shared/ui/confirm-dialog'
import { getRouteApi } from '@tanstack/react-router'

const routeApi = getRouteApi('/_authed/groups/')

export function GroupsPage() {
  const deps = routeApi.useLoaderDeps()
  const {
    data: { rows: groups, total, page, pageSize },
  } = useSuspenseQuery(groupQueries.search(deps))
  const isManager = useIsManager()
  const { q } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()
  const confirm = useConfirm()
  const deleteGroup = useMutation({
    mutationFn: (groupId: string) => deleteGroupFn({ data: { groupId } }),
    // Group names appear on files, share links and members.
    meta: { errorMessage: 'Suppression impossible', invalidates: [groupKeys.all, songKeys.all, playlistKeys.all, memberKeys.all] },
  })
  const sorting: Sort<'name'> = { sort: 'name', dir: deps.dir }
  const sortBy = ({ dir }: Sort<'name'>) => navigate({ search: (prev) => ({ ...prev, dir, page: undefined }) })
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const [open, setOpen] = useState(false)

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

  const isEmpty = total === 0 && !q
  const createDialog = isManager ? (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          Créer un groupe
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Créer un groupe</DialogTitle>
          <DialogDescription>Par exemple : Sopranos, Basses, Chorale enfants…</DialogDescription>
        </DialogHeader>
        <CreateGroupDialogForm onCreated={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  ) : null

  return (
    <Page>
      <PageHeader
        title="Groupes"
        description="Les pupitres de la chorale : Sopranos, Altos, Ténors, Basses…"
        action={isEmpty ? null : createDialog}
      />

      {isManager ? (
        <p className="rounded-xl bg-secondary p-4 text-secondary-foreground">
          <strong>À quoi ça sert ?</strong> À partager à chacun les bons fichiers. Exemple : réservez un enregistrement
          aux « Basses », et il ne sera pas dans le lien envoyé aux « Sopranos ».
        </p>
      ) : null}

      {isEmpty ? (
        <EmptyState icon={Tag} title="Aucun groupe pour l'instant" action={createDialog}>
          {isManager ? 'Les groupes sont facultatifs : sans groupe, tout est partagé avec tout le monde.' : null}
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <SearchInput value={searchInput} placeholder="Rechercher un groupe…" onChange={setSearchInput} />
            <SortSelect columns={[{ column: 'name', label: 'Nom' }]} current={sorting} onSort={sortBy} />
          </div>
          {groups.length === 0 ? (
            <EmptyState icon={Tag} title="Aucun groupe trouvé">
              Vérifiez l'orthographe du nom.
            </EmptyState>
          ) : (
            <List label="Groupes">
              {groups.map((grp) => (
                <li key={grp.id} className="flex min-h-16 items-center gap-4 px-4 py-2">
                  <IconTile icon={Tag} />
                  <span className="min-w-0 flex-1 text-lg font-medium break-words">{grp.name}</span>
                  {isManager ? (
                    <Button
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      aria-label={`Supprimer ${grp.name}`}
                      onClick={async () => {
                        const ok = await confirm({
                          title: 'Supprimer ce groupe ?',
                          description: `« ${grp.name} » sera retiré de tous les fichiers et liens de partage qui l'utilisent.`,
                          confirmLabel: 'Supprimer',
                        })
                        if (!ok) return
                        deleteGroup.mutate(grp.id)
                      }}
                    >
                      Supprimer
                    </Button>
                  ) : null}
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

function CreateGroupDialogForm({ onCreated }: { onCreated: () => void }) {
  const createGroup = useMutation({
    mutationFn: (name: string) => createGroupFn({ data: { name } }),
    meta: { invalidates: [groupKeys.all] },
  })

  const form = useAppForm({
    defaultValues: { name: '' },
    validators: { onChange: CreateGroupForm },
    onSubmit: async ({ value, formApi }) => {
      try {
        await createGroup.mutateAsync(value.name)
      } catch {
        return // shown inline below
      }
      formApi.reset()
      onCreated()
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
        children={(field) => <field.TextField label="Nom" placeholder="Sopranos" autoFocus />}
      />
      {createGroup.isError ? <p className="text-base text-destructive">Impossible de créer le groupe</p> : null}
      <form.AppForm>
        <form.SubmitButton label="Créer ce groupe" pendingLabel="Création…" />
      </form.AppForm>
    </form>
  )
}
