import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from '@tanstack/react-router'
import Auth, { Controls, readLastUser } from './Auth'
import { FullPage } from './Backdrop'
import Landing from './Landing'
import LoadError from './LoadError'
import Shell from './Shell'
import { useQuery } from '@tanstack/react-query'
import { demoQuery, useMe } from './session'

// Decides between the landing page, the login screen and the app, for every address. At an unknown one `lost`
// is the not-found page: in the app's frame after login, alone before it (a login there would promise a page).
export default function Gate({ lost }: { lost?: ReactNode }) {
  const me = useMe()
  // asked alongside, so the login card is drawn once, with or without its demo button
  const demo = useQuery(demoQuery)
  const { pathname } = useLocation()
  if (me.isPending) return null
  if (me.isError) {
    // the server is unreachable: say so, with a retry, rather than showing a login that can't work
    return (
      <FullPage>
        <LoadError error={me.error} retry={() => me.refetch()} />
      </FullPage>
    )
  }
  if (!me.data && lost)
    return (
      <FullPage>
        <div className="absolute top-4 right-4 z-10">
          <Controls />
        </div>
        {lost}
      </FullPage>
    )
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
    <Shell me={me.data}>{lost ?? <Outlet />}</Shell>
  )
}

