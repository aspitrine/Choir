import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { ExternalLink, Link2, Link2Off } from 'lucide-react'
import { Button } from '@/shared/ui/primitives/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/primitives/dialog'
import { createShareLinkFn, revokeShareLinkFn } from '@/features/sharing/server/sharing.functions'
import { playlistKeys } from '@/features/playlists/ui/queries'
import { AudienceField, audienceGroupIds, audienceOf, isAudienceComplete } from '@/features/groups/ui/audience-field'
import { useConfirm } from '@/shared/ui/confirm-dialog'
import { CopyLinkButton } from '@/shared/ui/copy-link-button'
import { ManageMenu } from '@/shared/ui/manage-menu'
import { Section } from '@/shared/ui/page'

type Group = { id: string; name: string }

export function ShareLinksCard({
  playlistId,
  shareLinks,
  allGroups,
  isManager,
}: {
  playlistId: string
  shareLinks: Array<{
    link: { id: string; token: string; revokedAt: string | Date | null }
    groups: Array<Group>
  }>
  allGroups: Array<Group>
  isManager: boolean
}) {
  const confirm = useConfirm()
  const [createOpen, setCreateOpen] = useState(false)
  const revokeLink = useMutation({
    mutationFn: (shareLinkId: string) => revokeShareLinkFn({ data: { shareLinkId } }),
    meta: { errorMessage: 'Désactivation impossible', invalidates: [playlistKeys.shareLinks(playlistId)] },
  })
  // Read after mount only — window.location during SSR would mismatch the client render.
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])

  const active = shareLinks.filter((s) => !s.link.revokedAt)

  return (
    <Section
      title="Partager"
      description="Avec un lien, chacun peut écouter et lire les partitions sans créer de compte."
    >
      {active.length > 0 ? (
        <ul aria-label="Liens de partage" className="divide-y border-y">
          {active.map(({ link, groups }) => {
            const audience = groups.length === 0 ? 'Tout le monde' : groups.map((g) => g.name).join(', ')
            const url = `${origin}/s/${link.token}`
            return (
              <li key={link.id} className="space-y-3 py-4">
                <div>
                  <p className="text-lg font-medium break-words">{audience}</p>
                  <p className="text-muted-foreground">
                    {groups.length === 0 ? 'Tous les fichiers' : 'Leurs fichiers et les fichiers communs'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <CopyLinkButton url={url} />
                  <Button variant="ghost" asChild>
                    <a href={url} target="_blank" rel="noreferrer">
                      <ExternalLink aria-hidden />
                      Voir
                    </a>
                  </Button>
                  {isManager ? (
                    <ManageMenu
                      name={`le lien pour ${audience}`}
                      actions={[
                        {
                          label: 'Désactiver ce lien',
                          icon: Link2Off,
                          destructive: true,
                          onSelect: async () => {
                            const ok = await confirm({
                              title: 'Désactiver ce lien ?',
                              description:
                                "Les personnes qui l'ont reçu ne pourront plus l'ouvrir. Il ne pourra pas être réactivé, mais vous pourrez en créer un autre.",
                              confirmLabel: 'Désactiver',
                            })
                            if (!ok) return
                            revokeLink.mutate(link.id)
                          },
                        },
                      ]}
                    />
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground">Aucun lien pour l'instant</p>
      )}

      {isManager ? (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button variant={active.length > 0 ? 'outline' : 'default'}>
              <Link2 aria-hidden />
              Créer un lien
            </Button>
          </DialogTrigger>
          <DialogContent>
            <CreateLinkForm
              playlistId={playlistId}
              allGroups={allGroups}
              origin={origin}
              onClose={() => setCreateOpen(false)}
            />
          </DialogContent>
        </Dialog>
      ) : null}
    </Section>
  )
}

function CreateLinkForm({
  playlistId,
  allGroups,
  origin,
  onClose,
}: {
  playlistId: string
  allGroups: Array<Group>
  origin: string
  onClose: () => void
}) {
  const [audience, setAudience] = useState(audienceOf)
  const createLink = useMutation({
    mutationFn: (groupIds: Array<string>) => createShareLinkFn({ data: { playlistId, groupIds } }),
    meta: { errorMessage: 'Création du lien impossible', invalidates: [playlistKeys.shareLinks(playlistId)] },
  })

  if (createLink.data) {
    const url = `${origin}/s/${createLink.data.token}`
    return (
      <>
        <DialogHeader>
          <DialogTitle>Votre lien est prêt</DialogTitle>
          <DialogDescription>Copiez-le, puis collez-le dans un message ou un e-mail à votre chorale.</DialogDescription>
        </DialogHeader>
        <p className="rounded-lg bg-muted p-3 break-all select-all">{url}</p>
        <CopyLinkButton url={url} variant="default" />
        <Button variant="outline" onClick={onClose}>
          Terminé
        </Button>
      </>
    )
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Créer un lien</DialogTitle>
        <DialogDescription>Toute personne qui reçoit ce lien pourra ouvrir la playlist.</DialogDescription>
      </DialogHeader>
      <AudienceField
        allGroups={allGroups}
        value={audience}
        onChange={setAudience}
        everyoneHint="Le lien montre tous les fichiers."
        limitedHint="Le lien montre leurs fichiers et les fichiers communs."
      />
      <Button
        disabled={createLink.isPending || !isAudienceComplete(audience)}
        onClick={() => createLink.mutate(audienceGroupIds(audience))}
      >
        {createLink.isPending ? 'Création…' : 'Créer ce lien'}
      </Button>
    </>
  )
}
