import { Label } from '@/shared/ui/primitives/label'
import { Select } from '@/shared/ui/primitives/select'
import { useFieldContext } from '@/shared/ui/form/form-context'

export function SelectField({
  label,
  options,
}: {
  label: string
  options: Array<{ value: string; label: string }>
}) {
  const field = useFieldContext<string>()

  return (
    <div className="space-y-1">
      <Label htmlFor={field.name}>{label}</Label>
      <Select
        id={field.name}
        value={field.state.value}
        options={options}
        onBlur={field.handleBlur}
        onChange={field.handleChange}
      />
    </div>
  )
}
