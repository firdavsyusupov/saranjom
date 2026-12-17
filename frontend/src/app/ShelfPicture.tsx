import { useEffect, useRef } from 'react'
import { usePrefs } from './prefs'
import { back, BEAM, camera, CARTON, CELL, drawBox, drawPlace, drawShadow, FADED, fit, inOut, ORANGE, out, PITCH, pill, POST, reduced, span, STEP, type Camera, type Paint } from './rack'

// The small picture on an error panel, two shelves of the logo's rack: one carton missing (a record that isn't
// there), locked (not for this role), its upper shelf given way (our own crash), or empty (no connection).
// It puts itself together once, in under two seconds, and rests.
export type Trouble = 'missing' | 'locked' | 'broken' | 'offline'

const SX = STEP / CELL
const SY = PITCH / CELL
const L = -2.1 // the shelves' left end
const W = 4.2
const PALE_POST: Paint = [['#6b82bd'], ['#51679f'], ['#93a6d6']]
const PALE_BEAM: Paint = [['#93a6d6'], ['#7288bf'], ['#b3c1e4']]
const col = (c: number) => (c - 1) * SX - 0.5

function draw(canvas: HTMLCanvasElement, kind: Trouble, t: number, dark: boolean) {
  const { ctx, w, h } = fit(canvas)
  const s = w / 6.4
  const cam = camera(-24, 15, s, w / 2, h / 2 + 4, 1.1, 0.02)
  const locked = kind === 'locked'
  const grow = (n: number) => out(span(t, n * 0.09, 0.45))
  drawShadow(ctx, cam(0, -0.5, 0.6), s * 3, s * 0.7, dark ? 0.5 : 0.2)
  const posts = (z: number) => [L - 0.1, L + W - 0.1].forEach((x) => drawBox(ctx, cam, [x, -0.5, z], [0.2, 3.3 * grow(0), 0.2], locked ? PALE_POST : POST))
  posts(-0.1)
  for (const level of [0, 1]) {
    const y = level * SY
    if (kind === 'broken' && level === 1) {
      // the right end drops, and the cartons slide down to it
      const a = -0.3 * out(span(t, 0.9, 0.35))
      const slide = inOut(span(t, 1.1, 0.6))
      const tilted: Camera = (px, py, pz) => cam(L + (px - L) * Math.cos(a) - (py - y) * Math.sin(a), y + (px - L) * Math.sin(a) + (py - y) * Math.cos(a), pz)
      drawBox(ctx, tilted, [L, y - 0.2, 0], [W, 0.17, 1.3], BEAM)
      for (const c of [2, 1, 0]) drawBox(ctx, tilted, [Math.min(col(c) + slide * (0.5 + c * 0.1), L + W - 1.1 - (2 - c) * 1.06), y, 0.15], [1, 1, 1], CARTON)
      continue
    }
    drawBox(ctx, cam, [L, y - 0.2, 0], [W * grow(1 + level), 0.17, 1.3], locked ? PALE_BEAM : BEAM)
    for (const c of [2, 1, 0]) {
      const q = span(t, 0.3 + (c + level * 3) * 0.07, 0.35)
      if (kind === 'offline') drawPlace(ctx, cam, [col(c), y, 0.15], dark ? '#a0beff' : '#6f93ea')
      else if (kind === 'missing' && level === 1 && c === 1) drawPlace(ctx, cam, [col(c), y, 0.15], ORANGE[dark ? 0 : 2])
      else if (q > 0 && !(kind === 'broken' && c === 2)) {
        ctx.globalAlpha = q
        drawBox(ctx, cam, [col(c), y + (1 - q) * (1 - q) * 1.2, 0.15], [1, 1, 1], locked ? FADED : CARTON)
        ctx.globalAlpha = 1
      }
    }
  }
  posts(1.25)
  const k = back(span(t, 0.8, 0.4), 2)
  if (locked && t > 0.8) drawLock(ctx, cam(0, 1.1, 1.5), s * 1.15 * k)
}

function drawLock(ctx: CanvasRenderingContext2D, [x, y]: number[], q: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = '#dfe8ff'
  ctx.lineWidth = q * 0.2
  ctx.beginPath()
  ctx.moveTo(-q * 0.4, 0)
  ctx.arc(0, -q * 0.42, q * 0.4, Math.PI, 0)
  ctx.lineTo(q * 0.4, 0)
  ctx.stroke()
  ctx.fillStyle = ORANGE[0]
  pill(ctx, -q * 0.72, -q * 0.2, q * 1.44, q * 1.16, q * 0.24)
  ctx.fillStyle = '#8c4c08' // the keyhole
  ctx.beginPath()
  ctx.arc(0, q * 0.32, q * 0.15, 0, Math.PI * 2)
  ctx.fill()
  pill(ctx, -q * 0.055, q * 0.34, q * 0.11, q * 0.34, q * 0.05)
  ctx.restore()
}

export default function ShelfPicture({ kind }: { kind: Trouble }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { dark } = usePrefs()
  useEffect(() => {
    let raf = 0
    let start: number | undefined
    const tick = (now: number) => {
      start ??= now
      const t = reduced() ? 2 : (now - start) / 1000
      if (ref.current) draw(ref.current, kind, t, dark)
      if (t < 2) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [kind, dark])
  return <canvas ref={ref} className="h-40 w-[210px]" aria-hidden="true" />
}
