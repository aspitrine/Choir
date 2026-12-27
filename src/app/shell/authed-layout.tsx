import { Outlet } from '@tanstack/react-router'
import { AppSidebar } from '@/app/shell/app-sidebar'
import { ConfirmProvider } from '@/shared/ui/confirm-dialog'
import { useRole } from '@/features/auth/ui/queries'
import { useIdentifyMember } from '@/app/shell/analytics'

export function AuthedLayout() {
  const role = useRole()
  useIdentifyMember(role)

  return (
    <ConfirmProvider>
      <div className="min-h-dvh pb-[var(--bottom-nav-height)] md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
        <AppSidebar role={role} />
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </ConfirmProvider>
  )
}
