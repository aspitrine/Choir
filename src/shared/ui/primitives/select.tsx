import type { ReactNode } from 'react'
import { Select as SelectPrimitive } from 'radix-ui'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/shared/ui/lib/utils'

/**
 * Pick one value from a short list. Radix provides the keyboard support, the
 * type-ahead and the screen reader semantics of a native select.
 * Name it with `aria-label`, or with a `<Label htmlFor>` pointing at `id`.
 */
export function Select<Value extends string>({
  value,
  options,
  onChange,
  onBlur,
  id,
  icon,
  className,
  'aria-label': ariaLabel,
}: {
  value: Value
  options: ReadonlyArray<{ value: Value; label: string }>
  onChange: (value: Value) => void
  onBlur?: () => void
  id?: string
  icon?: ReactNode
  className?: string
  'aria-label'?: string
}) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={(next) => onChange(next as Value)}>
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        onBlur={onBlur}
        className={cn(
          'group flex h-11 w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-3 text-left text-base transition-colors outline-none hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:border-ring data-[state=open]:bg-accent [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground',
          className,
        )}
      >
        {icon}
        <span className="min-w-0 flex-1 truncate">
          {/* Explicit text: Radix only knows the selected label once mounted, so not in the server render. */}
          <SelectPrimitive.Value>{options.find((o) => o.value === value)?.label}</SelectPrimitive.Value>
        </span>
        <ChevronDown aria-hidden className="transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none" />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 motion-reduce:animate-none"
        >
          <SelectPrimitive.Viewport className="space-y-1 p-1.5">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2 text-base outline-none select-none data-highlighted:bg-accent data-[state=checked]:font-medium data-[state=checked]:text-primary"
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <span className="size-5 shrink-0">
                  <SelectPrimitive.ItemIndicator>
                    <Check className="size-5" aria-hidden />
                  </SelectPrimitive.ItemIndicator>
                </span>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}
