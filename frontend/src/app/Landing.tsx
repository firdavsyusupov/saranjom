// The public site's front door (saranjom.uz): what Saranjom does, shown with real screens of the demo
// company, a demo button and the way to sign up. Gate shows it to logged-out visitors at / on a server
// with a demo; a self-hosted copy opens on its login instead. The pictures are retaken by
// scripts/screenshots.sh.
import { useEffect, useState, type CSSProperties } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { AlertCircle, Boxes, Code, Eye, FileDown, FileSpreadsheet, Loader2, LogIn, ShieldCheck, Smartphone, SquareKanban, UserPlus, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Controls, errorKey } from './Auth'
import Backdrop from './Backdrop'
import type { Key } from './i18n'
import { usePrefs } from './prefs'
import LogoIntro from './LogoIntro'
import { enterDemo } from './session'
import './landing.css'

const GITHUB = 'https://github.com/xelland042/saranjom'
const LINKS = [
  { label: 'GitHub', href: GITHUB },
  { label: 'Telegram', href: 'https://t.me/saranjom_erp' },
  { label: 'Instagram', href: 'https://www.instagram.com/saranjomuz' },
]

// the three main screens, each beside what it answers
const ROWS: { head: Key; text: Key; shot: string; alt: Key }[] = [
  { head: 'lpDebtsHead', text: 'lpDebtsText', shot: 'debts', alt: 'lpShotDebts' },
  { head: 'lpOrdersHead', text: 'lpOrdersText', shot: 'order', alt: 'lpShotOrder' },
  { head: 'lpProfitHead', text: 'lpProfitText', shot: 'profit', alt: 'lpShotProfit' },
]

const CARDS: { icon: LucideIcon; color: string; head: Key; text: Key }[] = [
  { icon: Boxes, color: 'var(--green)', head: 'stock', text: 'lpStockText' },
  { icon: FileDown, color: 'var(--amber)', head: 'lpOneCHead', text: 'lpOneCText' },
  { icon: FileSpreadsheet, color: 'var(--accent)', head: 'lpExcelHead', text: 'lpExcelText' },
  { icon: ShieldCheck, color: 'var(--violet)', head: 'lpRolesHead', text: 'lpRolesText' },
  { icon: SquareKanban, color: 'var(--red)', head: 'tasks', text: 'lpTasksText' },
  { icon: Smartphone, color: 'var(--blue)', head: 'lpPhoneHead', text: 'lpPhoneText' },
]

// One demo entry for both buttons, so either shows the other as busy.
function useDemo() {
  const qc = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<Key | null>(null)
  async function run() {
    setBusy(true)
    setError(null)
    try {
      await enterDemo(qc)
    } catch (e) {
      setError(errorKey(e))
      setBusy(false)
    }
  }
  return { busy, error, run }
}

function Actions({ demo, center }: { demo: ReturnType<typeof useDemo>; center?: boolean }) {
  const { t } = usePrefs()
  return (
    <div className={`grid gap-3 ${center ? 'text-center' : ''}`}>
      <div className={`flex flex-wrap gap-3 ${center ? 'justify-center' : ''}`}>
        <Button size="lg" disabled={demo.busy} onClick={demo.run}>
          {demo.busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Eye aria-hidden="true" />}
          {t('seeDemo')}
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link to="/signup">
            <UserPlus aria-hidden="true" />
            {t('signupTab')}
          </Link>
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{t('seeDemoHint')}</p>
      {demo.error && (
        <p role="alert" className="flex items-start gap-2 rounded-2xl bg-red/10 px-3.5 py-2.5 text-sm text-red">
          <AlertCircle className="mt-0.5 size-4 flex-none" aria-hidden="true" />
          {t(demo.error)}
        </p>
      )}
    </div>
  )
}

// A screen of the demo company, with a phone-sized version for phones (most visitors come on one).
function Shot({ name, alt, first }: { name: string; alt: string; first?: boolean }) {
  return (
    <picture className="lp-shot">
      <source media="(max-width: 640px)" srcSet={`/shots/${name}-phone.jpg`} width={780} height={1200} />
      <img src={`/shots/${name}.jpg`} alt={alt} width={1120} height={700} loading={first ? 'eager' : 'lazy'} decoding="async" />
    </picture>
  )
}

export default function Landing() {
  const { look, lang, t } = usePrefs()
  const demo = useDemo()
  const title = t('lpTitle')
  useEffect(() => {
    document.title = title
    return () => {
      document.title = 'Saranjom'
    }
  }, [title])

  return (
    <div className="sp lp" data-look={look} lang={lang}>
      <Backdrop />
      <div className="mx-auto grid max-w-6xl gap-20 px-5 pt-5 pb-10 sm:gap-28 sm:px-8">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="tile tile-brand" style={{ '--t': '36px' } as CSSProperties} aria-hidden="true" />
            <span className="text-lg font-semibold">Saranjom</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Controls compact />
            <Button size="sm" variant="secondary" asChild>
              <Link to="/login">
                <LogIn aria-hidden="true" />
                {t('loginTab')}
              </Link>
            </Button>
          </div>
        </header>

        <main className="grid gap-20 sm:gap-28">
          <section className="rise grid items-center gap-10 lg:grid-cols-[5fr_7fr]">
            <div className="grid gap-5">
              <div className="mb-3">
                <LogoIntro />
              </div>
              <p className="text-sm font-semibold tracking-wide text-(--accent) uppercase">{t('lpEyebrow')}</p>
              <h1 className="text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">{t('lpHead')}</h1>
              <p className="text-lg text-pretty text-muted-foreground">{t('lpSub')}</p>
              <div className="mt-2">
                <Actions demo={demo} />
              </div>
            </div>
            <Shot name="dashboard" alt={t('lpShotHome')} first />
          </section>

          {ROWS.map((r, i) => (
            <section key={r.shot} className={`grid items-center gap-8 ${i % 2 ? 'lg:grid-cols-[7fr_5fr]' : 'lg:grid-cols-[5fr_7fr]'}`}>
              <div className={`glass grid gap-3 p-6 sm:p-8 ${i % 2 ? 'lg:order-2' : ''}`}>
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t(r.head)}</h2>
                <p className="text-pretty text-muted-foreground">{t(r.text)}</p>
              </div>
              <Shot name={r.shot} alt={t(r.alt)} />
            </section>
          ))}

          <section className="grid gap-6" aria-labelledby="lp-more">
            <h2 id="lp-more" className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('lpMore')}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CARDS.map(({ icon: Icon, color, head, text }) => (
                <li key={head} className="glass grid content-start gap-3 p-6">
                  <span className="tile" style={{ '--c': color, '--t': '40px' } as CSSProperties} aria-hidden="true">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="text-lg font-semibold">{t(head)}</h3>
                  <p className="text-sm text-pretty text-muted-foreground">{t(text)}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="glass grid items-center gap-5 p-6 sm:p-8 md:grid-cols-[1fr_auto]">
            <div className="grid gap-2">
              <h2 className="text-2xl font-semibold tracking-tight">{t('lpOpenHead')}</h2>
              <p className="text-pretty text-muted-foreground">{t('lpOpenText')}</p>
            </div>
            <Button variant="outline" asChild className="justify-self-start">
              <a href={GITHUB} target="_blank" rel="noopener">
                <Code aria-hidden="true" />
                GitHub
              </a>
            </Button>
          </section>

          <section className="grid justify-items-center gap-4 text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('lpTryHead')}</h2>
            <p className="max-w-xl text-lg text-pretty text-muted-foreground">{t('lpTryText')}</p>
            <div className="mt-2">
              <Actions demo={demo} center />
            </div>
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-(--line) pt-6 text-sm text-muted-foreground">
          <span>Saranjom · AGPL-3.0</span>
          <nav className="flex gap-5">
            {LINKS.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener" className="underline-offset-4 hover:text-foreground hover:underline">
                {l.label}
              </a>
            ))}
          </nav>
        </footer>
      </div>
    </div>
  )
}
