import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import type { Key } from '../i18n'
import { lostRack, type LostRack } from '../lostRack'
import { usePrefs } from '../prefs'
import './not-found.css'

// An unknown address: a rack of cartons spelling 404, the last one fallen from its place (lostRack.ts). That
// carton says why the page isn't here, a different joke each time; tapped, it goes into its place in our logo.
// Jokes live on this page only: every other error meets someone in the middle of their work.
const JOKES: Key[] = ['lost1', 'lost2', 'lost3', 'lost4', 'lost5', 'lost6', 'lost7', 'lost8', 'lost9', 'lost10']

export default function NotFound() {
  const { t, dark } = usePrefs()
  const [joke, setJoke] = useState(() => Math.floor(Math.random() * JOKES.length))
  const [stage, setStage] = useState<'coming' | 'speaking' | 'tapped' | 'placed'>('coming')
  const canvas = useRef<HTMLCanvasElement>(null)
  const hit = useRef<HTMLButtonElement>(null)
  const bubble = useRef<HTMLParagraphElement>(null)
  const home = useRef<HTMLAnchorElement>(null)
  const rack = useRef<LostRack>(null)
  const text = t(JOKES[joke])
  const speaking = stage === 'speaking'
  const placed = stage === 'placed'

  useEffect(() => {
    rack.current = lostRack(canvas.current!, hit.current!, {
      bubble: () => bubble.current,
      landed: () => {
        rack.current?.hop()
        setStage((s) => (s === 'coming' ? 'speaking' : s))
      },
      placed: () => {
        // the carton's button goes away: someone on the keyboard goes on from the next one
        if (document.activeElement === hit.current) home.current?.focus({ preventScroll: true })
        setStage('placed')
      },
    })
    return () => rack.current?.stop()
  }, [])
  useEffect(() => {
    if (rack.current) rack.current.dark = dark
  }, [dark])
  // as wide as its longest line: wrapped text would leave the bubble at its full width
  useLayoutEffect(() => {
    const el = bubble.current
    if (!el) return
    el.style.width = ''
    const right = Math.max(...[...el.children].map((w) => (w as HTMLElement).offsetLeft + (w as HTMLElement).offsetWidth))
    el.style.width = `${Math.ceil(right + parseFloat(getComputedStyle(el).paddingRight)) + 1}px`
  }, [text, speaking])

  return (
    <section className="lost">
      <div className="lost-art">
        <canvas ref={canvas} className="absolute inset-0 size-full" aria-hidden="true" />
        <div aria-live="polite">
          {speaking && (
            <p key={text} ref={bubble} className="lost-bubble">
              {words(text).map(([word, delay], i) => (
                <span key={i} style={{ animationDelay: `${delay}s` }}>{word} </span>
              ))}
            </p>
          )}
        </div>
        <button
          ref={hit}
          type="button"
          className="lost-hit"
          hidden={placed}
          aria-label={t('lostHint')}
          onClick={() => {
            rack.current?.tap()
            setStage('tapped')
          }}
        />
      </div>
      <div className="lost-text">
        <h1>{t(placed ? 'lostPlaced' : 'lostTitle')}</h1>
        <p className="text-(--text-2)">{t(placed ? 'lostPlacedText' : 'notFoundText')}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2.5">
          <Button asChild size="lg">
            <Link ref={home} to="/">{t('goHome')}</Link>
          </Button>
          {!placed && (
            <Button
              size="lg"
              variant="outline"
              disabled={stage === 'tapped'}
              onClick={() => {
                setJoke((joke + 1) % JOKES.length)
                setStage('speaking')
                rack.current?.hop()
              }}
            >
              {t('lostMore')}
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground" aria-hidden="true">{placed ? ' ' : t('lostHint')}</p>
      </div>
    </section>
  )
}

// The joke's words with when each appears, in seconds: one after another, with a breath after a sentence,
// since the second one is the point.
function words(text: string) {
  let at = 0.15
  return text.split(' ').map((w): [string, number] => {
    const delay = at
    at += /[.?!…:]["”»]?$/.test(w) ? 0.6 : 0.085
    return [w, Math.round(delay * 1000) / 1000]
  })
}
