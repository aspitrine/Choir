import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/shared/ui/primitives/button'

export function CopyLinkButton({ url, variant = 'outline' }: { url: string; variant?: 'default' | 'outline' }) {
  const [copied, setCopied] = useState(false)

  return (
    <Button
      type="button"
      variant={variant}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url)
        } catch {
          toast.error('Copie impossible sur cet appareil')
          return
        }
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      }}
    >
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      {copied ? 'Lien copié' : 'Copier le lien'}
    </Button>
  )
}
