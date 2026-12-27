import { CopyLinkButton } from '@/shared/ui/copy-link-button'
import { buildInviteLink } from '@/features/members/domain/invitation'
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Pencil, UserMinus, UserPlus, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/shared/ui/primitives/button'
import { Badge } from '@/shared/ui/primitives/badge'
import { Input } from '@/shared/ui/primitives/input'
import { Label } from '@/shared/ui/primitives/label'
import { Select } from '@/shared/ui/primitives/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/shared/ui/primitives/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/primitives/tabs'
import { EmptyState, List, Page, PageHeader } from '@/shared/ui/page'
import { SearchInput } from '@/shared/ui/list-controls'
import { ManageMenu, type ManageAction } from '@/shared/ui/manage-menu'
import { TablePager } from '@/shared/ui/table-pager'
import { useConfirm } from '@/shared/ui/confirm-dialog'
import {
  createInviteFn,
  updateInviteFn,
  revokeInviteFn,
  updateMemberProfileFn,
  updateMemberRoleFn,
  updateMemberGroupsFn,
  removeMemberFn,
} from '@/features/members/server/members.functions'
import { FIRST_PAGE, memberKeys, memberQueries } from '@/features/members/ui/queries'
import { groupQueries } from '@/features/groups/ui/queries'
import { GroupCheckboxes } from '@/features/groups/ui/audience-field'
import { isManagerRole, useRole } from '@/features/auth/ui/queries'
import { useSearchPaging } from '@/shared/ui/hooks/use-search-paging'
import { authClient, useSession } from '@/features/auth/ui/auth-client'
import type { AssignableRole as InviteRole } from '@/features/auth/domain/roles'
import { ROLE_DESCRIPTIONS, roleLabel } from '@/features/members/ui/role-labels'
import type { Page as ResultPage } from '@/shared/domain/pagination'
import { DeleteOrganizationCard } from '@/features/organizations/ui/delete-organization-card'
import { RenameOrganizationCard } from '@/features/organizations/ui/rename-organization-card'

const EMPTY_PAGE = { rows: [], total: 0, page: 1, pageSize: 1 }

type MemberRow = {
  member: { id: string; role: string }
  user: { id: string; name: string; email: string }
  groups: Array<{ id: string; name: string }>
}
type InvitationRow = {
  invitation: {
    id: string
    email: string
    role: string
    firstName: string | null
    lastName: string | null
    secret: string | null
  }
  groups: Array<{ id: string; name: string }>
}

export function MembersPage() {
  const { data: allGroups } = useSuspenseQuery(groupQueries.options())
  const role = useRole()
  const { data: session } = useSession()
  const { data: activeOrganization } = authClient.useActiveOrganization()
  const isManager = isManagerRole(role)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [tab, setTab] = useState('members')
  // Same queries as the first page of each list.
  const memberCount = useQuery(memberQueries.list(FIRST_PAGE)).data?.total ?? 0
  const invitationCount = useQuery(memberQueries.invitations(FIRST_PAGE)).data?.total ?? 0

  return (
    <Page>
      <PageHeader
        title="Membres"
        description="Les personnes qui ont un compte dans cette chorale. Pour écouter et lire une playlist, un lien de partage suffit."
        action={
          isManager ? (
            <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
              <DialogTrigger asChild>
                <Button>
                  <UserPlus aria-hidden />
                  Inviter quelqu'un
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Inviter quelqu'un</DialogTitle>
                  <DialogDescription>
                    Vous obtiendrez un lien à envoyer vous-même : aucun e-mail ne part automatiquement.
                  </DialogDescription>
                </DialogHeader>
                <InviteDialogForm
                  allGroups={allGroups}
                  orgName={activeOrganization?.name}
                  onClose={() => {
                    setInviteOpen(false)
                    setTab('invitations')
                  }}
                />
              </DialogContent>
            </Dialog>
          ) : null
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="members">Membres ({memberCount})</TabsTrigger>
          <TabsTrigger value="invitations">Invitations ({invitationCount})</TabsTrigger>
          {isManager ? <TabsTrigger value="settings">Réglages</TabsTrigger> : null}
        </TabsList>
        <TabsContent value="members">
          <ActiveMembers allGroups={allGroups} isManager={isManager} currentUserId={session?.user.id} />
        </TabsContent>
        <TabsContent value="invitations">
          <PendingInvitations allGroups={allGroups} isManager={isManager} orgName={activeOrganization?.name} />
        </TabsContent>
        {isManager ? (
          <TabsContent value="settings" className="space-y-6">
            <RenameOrganizationCard />
            {role === 'owner' ? <DeleteOrganizationCard /> : null}
          </TabsContent>
        ) : null}
      </Tabs>
    </Page>
  )
}

function ActiveMembers({
  allGroups,
  isManager,
  currentUserId,
}: {
  allGroups: Array<{ id: string; name: string }>
  isManager: boolean
  currentUserId: string | undefined
}) {
  const { searchInput, setSearchInput, params, setPage } = useSearchPaging()
  // First page is prefetched by the route loader; later pages keep the previous
  // results on screen while loading.
  const result = useQuery(memberQueries.list(params)).data ?? EMPTY_PAGE
  const page = params.page
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize))

  return (
    <div className="space-y-4">
      <SearchInput value={searchInput} placeholder="Rechercher un nom ou e-mail…" onChange={setSearchInput} />
      {result.rows.length === 0 ? (
        <EmptyState icon={Users} title="Aucun membre trouvé">
          Vérifiez l'orthographe du nom ou de l'e-mail.
        </EmptyState>
      ) : (
        <List label="Membres">
          {result.rows.map((row) => (
            <MemberRow
              key={row.member.id}
              row={row}
              allGroups={allGroups}
              isManager={isManager}
              isSelf={row.user.id === currentUserId}
            />
          ))}
        </List>
      )}
      <TablePager
        page={page}
        totalPages={totalPages}
        onPrev={() => setPage((p) => p - 1)}
        onNext={() => setPage((p) => p + 1)}
      />
    </div>
  )
}

function PendingInvitations({
  allGroups,
  isManager,
  orgName,
}: {
  allGroups: Array<{ id: string; name: string }>
  isManager: boolean
  orgName: string | undefined
}) {
  const confirm = useConfirm()
  const { searchInput, setSearchInput, params, setPage } = useSearchPaging()
  const result: ResultPage<InvitationRow> = useQuery(memberQueries.invitations(params)).data ?? EMPTY_PAGE
  const page = params.page
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])
  const revokeInvite = useMutation({
    mutationFn: (invitationId: string) => revokeInviteFn({ data: { invitationId } }),
    meta: { errorMessage: 'Annulation impossible', invalidates: [memberKeys.all] },
  })

  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize))

  return (
    <div className="space-y-4">
      {result.total > 0 || params.q ? (
        <SearchInput value={searchInput} placeholder="Rechercher un nom ou e-mail…" onChange={setSearchInput} />
      ) : null}
      {result.rows.length === 0 ? (
        <EmptyState icon={UserPlus} title={params.q ? 'Aucune invitation trouvée' : 'Aucune invitation en attente'}>
          {params.q ? null : "Les personnes invitées apparaissent ici jusqu'à ce qu'elles acceptent."}
        </EmptyState>
      ) : (
        <List label="Invitations">
          {result.rows.map(({ invitation, groups }) => (
            <InvitationItem
              key={invitation.id}
              invitation={invitation}
              groups={groups}
              allGroups={allGroups}
              isManager={isManager}
              url={buildInviteLink(origin, invitation.id, invitation.secret, invitation.email, orgName)}
              onRevoke={async () => {
                const ok = await confirm({
                  title: 'Annuler cette invitation ?',
                  description: `Le lien envoyé à « ${invitation.email} » ne fonctionnera plus.`,
                  confirmLabel: "Annuler l'invitation",
                  cancelLabel: 'Garder',
                })
                if (!ok) return
                revokeInvite.mutate(invitation.id)
              }}
            />
          ))}
        </List>
      )}
      <TablePager
        page={page}
        totalPages={totalPages}
        onPrev={() => setPage((p) => p - 1)}
        onNext={() => setPage((p) => p + 1)}
      />
    </div>
  )
}

function InvitationItem({
  invitation,
  groups,
  allGroups,
  isManager,
  url,
  onRevoke,
}: InvitationRow & {
  allGroups: Array<{ id: string; name: string }>
  isManager: boolean
  url: string
  onRevoke: () => void
}) {
  const [editOpen, setEditOpen] = useState(false)
  const name = [invitation.firstName, invitation.lastName].filter(Boolean).join(' ')
  return (
    <PersonRow name={name || invitation.email} email={name ? invitation.email : null} role={invitation.role} groups={groups}>
      <CopyLinkButton url={url} />
      {isManager ? (
        <ManageMenu
          name={name || invitation.email}
          actions={[
            { label: 'Modifier', icon: Pencil, onSelect: () => setEditOpen(true) },
            { label: "Annuler l'invitation", icon: UserMinus, destructive: true, onSelect: onRevoke },
          ]}
        />
      ) : null}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier l'invitation</DialogTitle>
            <DialogDescription>Le lien reste le même, sauf si l'e-mail change.</DialogDescription>
          </DialogHeader>
          <EditInviteForm invitation={invitation} groups={groups} allGroups={allGroups} onSaved={() => setEditOpen(false)} />
        </DialogContent>
      </Dialog>
    </PersonRow>
  )
}

/** One person per line: who, how to reach them, what they may do; actions wrap below on phones. */
function PersonRow({
  name,
  email,
  role,
  groups,
  children,
}: {
  name: string
  email: string | null
  role: string
  groups: Array<{ id: string; name: string }>
  children: ReactNode
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
      <span
        aria-hidden
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground uppercase"
      >
        {name.slice(0, 1)}
      </span>
      <div className="min-w-0 flex-1 basis-52">
        <p className="text-lg leading-snug font-medium break-words">{name}</p>
        {email ? <p className="break-words text-muted-foreground">{email}</p> : null}
        <div className="mt-1 flex flex-wrap gap-1">
          <Badge variant="outline">{roleLabel(role)}</Badge>
          {groups.map((g) => (
            <Badge key={g.id} variant="secondary">
              {g.name}
            </Badge>
          ))}
        </div>
      </div>
      {children}
    </li>
  )
}

function MemberRow({
  row,
  allGroups,
  isManager,
  isSelf,
}: {
  row: MemberRow
  allGroups: Array<{ id: string; name: string }>
  isManager: boolean
  isSelf: boolean
}) {
  const confirm = useConfirm()
  const [editOpen, setEditOpen] = useState(false)
  const removeMember = useMutation({
    mutationFn: () => removeMemberFn({ data: { memberId: row.member.id } }),
    meta: { errorMessage: 'Retrait impossible', invalidates: [memberKeys.all] },
  })

  const actions: Array<ManageAction> = [{ label: 'Modifier', icon: Pencil, onSelect: () => setEditOpen(true) }]
  if (row.member.role !== 'owner') {
    actions.push({
      label: 'Retirer de la chorale',
      icon: UserMinus,
      destructive: true,
      onSelect: async () => {
        const ok = await confirm({
          title: 'Retirer ce membre ?',
          description: `« ${row.user.name} » n'aura plus accès à cette chorale.`,
          confirmLabel: 'Retirer',
        })
        if (!ok) return
        removeMember.mutate()
      },
    })
  }

  return (
    <PersonRow name={row.user.name} email={row.user.email} role={row.member.role} groups={row.groups}>
      {isManager ? <ManageMenu name={row.user.name} actions={actions} /> : null}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier {row.user.name}</DialogTitle>
            <DialogDescription>{row.user.email}</DialogDescription>
          </DialogHeader>
          {/* Mounted on open: always starts from the current role and groups. */}
          <EditMemberForm row={row} allGroups={allGroups} isSelf={isSelf} onSaved={() => setEditOpen(false)} />
        </DialogContent>
      </Dialog>
    </PersonRow>
  )
}

function EditMemberForm({
  row,
  allGroups,
  isSelf,
  onSaved,
}: {
  row: MemberRow
  allGroups: Array<{ id: string; name: string }>
  isSelf: boolean
  onSaved: () => void
}) {
  const queryClient = useQueryClient()
  const memberId = row.member.id
  const canChangeRole = row.member.role !== 'owner' && !isSelf
  const [name, setName] = useState(row.user.name)
  const [email, setEmail] = useState(row.user.email)
  const [role, setRole] = useState(row.member.role)
  const [groupIds, setGroupIds] = useState(new Set(row.groups.map((g) => g.id)))
  const save = useMutation({
    mutationFn: async () => {
      // First: the server refuses some email changes, and says why.
      if (name.trim() !== row.user.name || email.trim().toLowerCase() !== row.user.email.toLowerCase()) {
        await updateMemberProfileFn({ data: { memberId, name: name.trim(), email: email.trim() } })
      }
      if (canChangeRole && role !== row.member.role) {
        await updateMemberRoleFn({ data: { memberId, role: role as InviteRole } })
      }
      await updateMemberGroupsFn({ data: { memberId, groupIds: [...groupIds] } })
    },
    meta: { invalidates: [memberKeys.all] },
    onSuccess: onSaved,
    // Some changes may have been saved before a later one failed: show what was stored.
    onError: () => queryClient.invalidateQueries({ queryKey: memberKeys.all }),
  })

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate()
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="member-name">Nom</Label>
        <Input id="member-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="member-email">Email</Label>
        <Input id="member-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <p className="text-base text-muted-foreground">
          C'est l'identifiant de connexion du compte. Il ne peut pas être changé ici si la personne fait partie d'autres
          chorales.
        </p>
      </div>
      <div className="space-y-1">
        <Label htmlFor="member-role">Rôle</Label>
        {canChangeRole ? (
          <RoleSelect id="member-role" value={role as InviteRole} onChange={setRole} />
        ) : (
          <p className="text-base text-muted-foreground">
            {roleLabel(row.member.role)} —{' '}
            {isSelf ? 'vous ne pouvez pas modifier votre propre rôle' : 'le rôle du propriétaire ne change pas'}
          </p>
        )}
      </div>
      <GroupsField allGroups={allGroups} selected={groupIds} onChange={setGroupIds} />
      {save.isError ? <p className="text-base text-destructive">{save.error.message || 'Enregistrement impossible'}</p> : null}
      <Button type="submit" className="w-full" disabled={save.isPending}>
        {save.isPending ? 'Enregistrement…' : 'Enregistrer'}
      </Button>
    </form>
  )
}

function EditInviteForm({
  invitation,
  groups,
  allGroups,
  onSaved,
}: {
  invitation: InvitationRow['invitation']
  groups: Array<{ id: string; name: string }>
  allGroups: Array<{ id: string; name: string }>
  onSaved: () => void
}) {
  const [firstName, setFirstName] = useState(invitation.firstName ?? '')
  const [lastName, setLastName] = useState(invitation.lastName ?? '')
  const [email, setEmail] = useState(invitation.email)
  const [role, setRole] = useState(invitation.role as InviteRole)
  const [groupIds, setGroupIds] = useState(new Set(groups.map((g) => g.id)))
  const save = useMutation({
    mutationFn: () =>
      updateInviteFn({
        data: {
          invitationId: invitation.id,
          email: email.trim(),
          firstName: firstName.trim() || null,
          lastName: lastName.trim() || null,
          role,
          groupIds: [...groupIds],
        },
      }),
    meta: { invalidates: [memberKeys.all] },
    onSuccess: ({ linkChanged }) => {
      if (linkChanged) toast.success('Nouveau lien d\'invitation : copiez-le pour l\'envoyer à la nouvelle adresse')
      onSaved()
    },
  })

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate()
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="edit-invite-firstname">Prénom</Label>
          <Input id="edit-invite-firstname" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoFocus />
        </div>
        <div className="space-y-1">
          <Label htmlFor="edit-invite-lastname">Nom</Label>
          <Input id="edit-invite-lastname" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="edit-invite-email">Email</Label>
        <Input id="edit-invite-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {email.trim().toLowerCase() !== invitation.email.toLowerCase() ? (
          <p className="text-base text-muted-foreground">L'ancien lien ne fonctionnera plus : un nouveau lien sera créé.</p>
        ) : null}
      </div>
      <div className="space-y-1">
        <Label htmlFor="edit-invite-role">Rôle</Label>
        <RoleSelect id="edit-invite-role" value={role} onChange={setRole} />
      </div>
      <GroupsField allGroups={allGroups} selected={groupIds} onChange={setGroupIds} />
      {save.isError ? <p className="text-base text-destructive">{save.error.message || 'Enregistrement impossible'}</p> : null}
      <Button type="submit" className="w-full" disabled={save.isPending}>
        {save.isPending ? 'Enregistrement…' : 'Enregistrer'}
      </Button>
    </form>
  )
}

function RoleSelect({ id, value, onChange }: { id: string; value: InviteRole; onChange: (role: InviteRole) => void }) {
  return (
    <Select
      id={id}
      value={value}
      options={[
        { value: 'member', label: ROLE_DESCRIPTIONS.member },
        { value: 'admin', label: ROLE_DESCRIPTIONS.admin },
      ]}
      onChange={onChange}
    />
  )
}

function GroupsField({
  allGroups,
  selected,
  onChange,
}: {
  allGroups: Array<{ id: string; name: string }>
  selected: Set<string>
  onChange: (next: Set<string>) => void
}) {
  if (allGroups.length === 0) return null
  return (
    <fieldset>
      <legend className="font-medium">Groupes (facultatif)</legend>
      <GroupCheckboxes allGroups={allGroups} selected={selected} onChange={onChange} />
    </fieldset>
  )
}

async function copyInviteLink(link: string) {
  try {
    await navigator.clipboard.writeText(link)
    toast.success('Lien copié')
  } catch {
    toast.error('Copie impossible — sélectionnez le lien manuellement')
  }
}

function InviteDialogForm({
  allGroups,
  orgName,
  onClose,
}: {
  allGroups: Array<{ id: string; name: string }>
  orgName: string | undefined
  onClose: () => void
}) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<InviteRole>('member')
  const [groupIds, setGroupIds] = useState<Set<string>>(new Set())
  const [inviteLink, setInviteLink] = useState<string | null>(null)
  const createInvite = useMutation({
    mutationFn: () =>
      createInviteFn({
        data: {
          email: email.trim(),
          firstName: firstName.trim() || null,
          lastName: lastName.trim() || null,
          role,
          groupIds: [...groupIds],
        },
      }),
    meta: { invalidates: [memberKeys.all] },
    onSuccess: async (created) => {
      const link = buildInviteLink(window.location.origin, created.id, created.secret, email.trim(), orgName)
      setInviteLink(link)
      await copyInviteLink(link)
    },
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    createInvite.mutate()
  }

  if (inviteLink) {
    return (
      <div className="space-y-3">
        <p className="text-base text-muted-foreground">
          Le lien est prêt. Envoyez-le à la personne invitée, par message ou par e-mail.
        </p>
        <code className="block w-full overflow-hidden rounded-md border bg-muted px-2 py-1.5 text-base break-all">
          {inviteLink}
        </code>
        <Button type="button" className="w-full" onClick={() => copyInviteLink(inviteLink)}>
          Copier le lien
        </Button>
        <Button type="button" variant="outline" className="w-full" onClick={onClose}>
          Terminé
        </Button>
      </div>
    )
  }

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="invite-firstname">Prénom</Label>
          <Input id="invite-firstname" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoFocus />
        </div>
        <div className="space-y-1">
          <Label htmlFor="invite-lastname">Nom</Label>
          <Input id="invite-lastname" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="invite-email">Email</Label>
        <Input
          id="invite-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jean.dupont@example.com"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="invite-role">Rôle</Label>
        <RoleSelect id="invite-role" value={role} onChange={setRole} />
      </div>
      <GroupsField allGroups={allGroups} selected={groupIds} onChange={setGroupIds} />
      {createInvite.isError ? (
        <p className="text-base text-destructive">Invitation impossible (email déjà invité ou déjà membre ?)</p>
      ) : null}
      <Button type="submit" className="w-full" disabled={createInvite.isPending}>
        {createInvite.isPending ? 'Création…' : "Créer le lien d'invitation"}
      </Button>
    </form>
  )
}
