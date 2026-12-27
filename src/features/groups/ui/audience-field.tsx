import { useId } from 'react'
import { Checkbox } from '@/shared/ui/primitives/checkbox'

type Group = { id: string; name: string }

/**
 * Who a file or a share link is for. The server reads "no group" as "everyone";
 * here that is an explicit choice, so an empty selection is never ambiguous.
 */
export type Audience = { limited: boolean; groupIds: Set<string> }

export const audienceOf = (groups: ReadonlyArray<Group> = []): Audience => ({
  limited: groups.length > 0,
  groupIds: new Set(groups.map((g) => g.id)),
})
export const audienceGroupIds = (a: Audience) => (a.limited ? [...a.groupIds] : [])
export const isAudienceComplete = (a: Audience) => !a.limited || a.groupIds.size > 0

export function AudienceField({
  allGroups,
  value,
  onChange,
  everyoneHint,
  limitedHint,
}: {
  allGroups: ReadonlyArray<Group>
  value: Audience
  onChange: (next: Audience) => void
  everyoneHint: string
  limitedHint: string
}) {
  const name = useId()
  if (allGroups.length === 0) return null
  const option = (limited: boolean, label: string, hint: string) => (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-checked:border-primary has-checked:bg-secondary/50">
      <input
        type="radio"
        name={name}
        className="mt-0.5 size-5 shrink-0 accent-primary"
        checked={value.limited === limited}
        onChange={() => onChange({ ...value, limited })}
      />
      <span>
        <span className="block font-medium">{label}</span>
        <span className="block text-muted-foreground">{hint}</span>
      </span>
    </label>
  )
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 font-medium">Pour qui ?</legend>
      {option(false, 'Tout le monde', everyoneHint)}
      {option(true, 'Certains groupes seulement', limitedHint)}
      {value.limited ? (
        <GroupCheckboxes
          allGroups={allGroups}
          selected={value.groupIds}
          onChange={(groupIds) => onChange({ limited: true, groupIds })}
        />
      ) : null}
    </fieldset>
  )
}

export function GroupCheckboxes({
  allGroups,
  selected,
  onChange,
}: {
  allGroups: ReadonlyArray<Group>
  selected: Set<string>
  onChange: (next: Set<string>) => void
}) {
  return (
    <div className="flex flex-wrap gap-x-6">
      {allGroups.map((grp) => (
        <label key={grp.id} className="flex min-h-11 cursor-pointer items-center gap-3">
          <Checkbox
            checked={selected.has(grp.id)}
            onCheckedChange={(checked) => {
              const next = new Set(selected)
              if (checked === true) next.add(grp.id)
              else next.delete(grp.id)
              onChange(next)
            }}
          />
          {grp.name}
        </label>
      ))}
    </div>
  )
}
