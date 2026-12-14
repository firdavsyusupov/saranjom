import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import Auth, { readLastUser } from './Auth'
import Backdrop from './Backdrop'
import Landing from './Landing'
import Shell from './Shell'
import { usePrefs } from './prefs'
import { useQuery } from '@tanstack/react-query'
import { demoQuery, useMe } from './session'

// Decides between the landing page, the login screen and the app, for every address, including unknown ones.
export default function Gate({ children = <Outlet /> }: { children?: ReactNode }) {
  const me = useMe()
  // asked alongside, so the login card is drawn once, with or without its demo button
  const demo = useQuery(demoQuery)
  const { look, t } = usePrefs()
  const { pathname } = useLocation()
  if (me.isPending) return null
  if (me.isError) {
    // the server is unreachable: say so, with a retry, rather than showing a login that can't work
    return (
      <div className="sp grid min-h-screen place-items-center p-6" data-look={look}>
        <Backdrop />
        <div className="glass grid justify-items-center gap-4 p-8 text-center">
          <p>{t('offline')}</p>
          <Button onClick={() => me.refetch()}>{t('retry')}</Button>
        </div>
      </div>
    )
  }
  if (!me.data) {
    if (demo.isPending) return null
    // The landing page is our public site's front door (only it has a demo); a self-hosted copy opens
    // on its login. Someone who has logged in on this browser before goes straight to the login.
    if (pathname === '/' && demo.data === true && !readLastUser()) return <Landing />
    return <Auth demo={demo.data === true} initialTab={pathname === '/signup' ? 'signup' : 'login'} />
  }
  // Logged in on the login's own addresses: home, before the shell draws. (A redirect from inside the
  // shell's page raced the shell's own one, for a role without the overview, and froze the tab.)
  if (pathname === '/login' || pathname === '/signup') return <Navigate to="/" replace />
  return (
    <Shell me={me.data}>{children}</Shell>
  )
}

