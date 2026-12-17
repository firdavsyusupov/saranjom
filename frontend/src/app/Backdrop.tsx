// What sits behind every screen: the wallpaper for Glass and Light, a dot grid for the Plain looks,
// and two soft glows. Shared by the login screen and the app shell.
import type { ReactNode } from 'react'
import { Wallpaper } from '@/playground/parts'
import { usePrefs } from './prefs'

// a page outside the app's frame: no connection, a crash, an unknown address for someone logged out
export function FullPage({ children }: { children: ReactNode }) {
  const { look } = usePrefs()
  return (
    <div className="sp grid min-h-screen place-items-center p-6" data-look={look}>
      <Backdrop />
      {children}
    </div>
  )
}

export default function Backdrop() {
  const { look } = usePrefs()
  return (
    <>
      {(look === 'glass' || look === 'light') && <Wallpaper look={look} />}
      {look === 'glass' && <div className="sp-shade" aria-hidden="true" />}
      {(look === 'plain' || look === 'plain-dark') && <div className="auth-grid" aria-hidden="true" />}
      <div className="auth-glow auth-glow-a" aria-hidden="true" />
      <div className="auth-glow auth-glow-b" aria-hidden="true" />
    </>
  )
}
