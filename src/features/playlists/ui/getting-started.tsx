import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { Button } from '@/shared/ui/primitives/button'
import { Section } from '@/shared/ui/page'
import { cn } from '@/shared/ui/lib/utils'
import { DEFAULT_SONG_SORT, type SongListParams } from '@/features/songs/domain/song'
import type { PlaylistListParams } from '@/features/playlists/domain/playlist'

/** Same parameters as the lists' first page: opening them reuses what the home page loaded. */
export const FIRST_SONGS: SongListParams = { q: '', page: 1, ...DEFAULT_SONG_SORT }
export const FIRST_PLAYLISTS: PlaylistListParams = { dir: 'asc' }

/** Guides a new choir to its first shared playlist, one step at a time. */
export function GettingStarted({ hasSongs, hasPlaylists }: { hasSongs: boolean; hasPlaylists: boolean }) {
  const steps = [
    {
      title: 'Ajoutez un chant',
      detail: 'Avec sa partition et ses enregistrements, si vous les avez.',
      done: hasSongs,
      to: '/songs',
      action: 'Commencer',
    },
    {
      title: 'Créez une playlist',
      detail: "Elle rassemble les chants d'une répétition ou d'un concert.",
      done: hasPlaylists,
      to: '/playlists',
      action: 'Continuer',
    },
    {
      title: 'Envoyez son lien à votre chorale',
      detail: 'Ils écoutent et lisent les partitions sans créer de compte.',
      done: false,
      to: '/playlists',
      action: 'Continuer',
    },
  ] as const
  const current = steps.findIndex((s) => !s.done)

  return (
    <Section title="Pour bien démarrer" description="Trois étapes suffisent.">
      <ol className="space-y-2">
        {steps.map((step, i) => (
          <li
            key={step.title}
            className={cn(
              'flex flex-col gap-3 rounded-lg p-3 sm:flex-row sm:items-center',
              i === current && 'bg-secondary text-secondary-foreground',
            )}
          >
            <span className="flex flex-1 items-center gap-4">
              <span
                aria-hidden
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-full border border-input font-bold',
                  (step.done || i === current) && 'border-primary bg-primary text-primary-foreground',
                )}
              >
                {step.done ? <Check className="size-5" /> : i + 1}
              </span>
              <span>
                <span className="block text-lg font-medium">
                  {step.title}
                  {step.done ? <span className="sr-only"> (fait)</span> : null}
                </span>
                <span className="block text-muted-foreground">{step.detail}</span>
              </span>
            </span>
            {i === current ? (
              <Button asChild>
                <Link to={step.to}>{step.action}</Link>
              </Button>
            ) : null}
          </li>
        ))}
      </ol>
    </Section>
  )
}
