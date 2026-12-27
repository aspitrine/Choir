import { useEffect, useState } from 'react'
import { useRouter } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Plus } from 'lucide-react'
import { Button } from '@/shared/ui/primitives/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/shared/ui/primitives/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/primitives/dropdown-menu'
import { authClient } from '@/features/auth/ui/auth-client'
import { useAppForm } from '@/shared/ui/form/form'
import { CreateOrganizationForm } from '@/features/organizations/domain/organization'

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function OrgSwitcher() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { data: organizations, refetch } = authClient.useListOrganizations()
  const { data: activeOrganization, isPending: activeOrgPending } = authClient.useActiveOrganization()
  const [createOpen, setCreateOpen] = useState(false)

  // Every cached query belongs to the previous choir (session and role included).
  // Reset, not remove: the mounted pages stay subscribed to their queries, so they
  // refetch for the new choir instead of keeping the previous one's data on screen.
  // Then the loaders run again (role checks and redirects).
  async function resetForActiveOrganization() {
    await queryClient.resetQueries()
    await router.invalidate()
  }

  async function switchTo(organizationId: string) {
    await authClient.organization.setActive({ organizationId })
    await resetForActiveOrganization()
  }

  // A session (e.g. after a fresh login) has no active org until one is picked —
  // skip that step for the common case of a single choir.
  useEffect(() => {
    if (!activeOrgPending && !activeOrganization && organizations?.length === 1) {
      switchTo(organizations[0].id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOrgPending, activeOrganization, organizations])

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="min-w-0 shrink justify-start gap-2 px-2 text-lg font-semibold md:w-full">
            <span className="truncate">{activeOrganization?.name ?? 'Sélectionner une chorale'}</span>
            <ChevronDown className="text-muted-foreground" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-auto min-w-64">
          {organizations?.map((org) => (
            <DropdownMenuItem
              key={org.id}
              onSelect={() => switchTo(org.id)}
            >
              {org.name}
              {org.id === activeOrganization?.id ? (
                <span className="ml-auto text-muted-foreground">Active</span>
              ) : null}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => setCreateOpen(true)}
          >
            <Plus className="size-4" />
            Créer une nouvelle chorale
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer une nouvelle chorale</DialogTitle>
            <DialogDescription>Elle deviendra votre chorale active</DialogDescription>
          </DialogHeader>
          <CreateOrganizationDialogForm
            onCreated={async () => {
              setCreateOpen(false)
              await refetch()
              await resetForActiveOrganization()
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}

function CreateOrganizationDialogForm({ onCreated }: { onCreated: () => void }) {
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { name: '' },
    validators: { onChange: CreateOrganizationForm },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const { error } = await authClient.organization.create({
        name: value.name,
        slug: slugify(value.name),
      })
      if (error) {
        setServerError(error.message ?? 'Impossible de créer la chorale')
        return
      }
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
        children={(field) => (
          <field.TextField label="Nom de la chorale" placeholder="Chorale Saint-Martin" autoFocus />
        )}
      />
      {serverError ? <p className="text-base text-destructive">{serverError}</p> : null}
      <form.AppForm>
        <form.SubmitButton label="Créer" pendingLabel="Création…" />
      </form.AppForm>
    </form>
  )
}
