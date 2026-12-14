import { useEffect, useRef, useState } from 'react'

// The landing page's logo, animated once as the page opens (about 4.5 s): a blueprint of the rack drawn in 3D
// line by line, with a dashed place left for the last carton; the view turns to face it and the drawing
// becomes the logo, the cartons settle along the S, the amber one falls into its place, a band of light
// crosses the tile. It is our video's animation, played faster and without its labels. Every frame is a
// function of time, drawn on a canvas; when it ends, public/logo.svg takes its place: keep the two in step.
// Nothing moves at reduced motion. Only for large places: at app sizes the motion reads as a flicker.

// the layout, in the logo's units (the tile is 0..100), as in logo.svg
const CELL = 10.5
const STEP = CELL + 3
const PITCH = 14
const X0 = 24.5
const Y0 = 16
const POST_TOP = 12
const POST_BOTTOM = 87.6
// the white cartons in the order they go in, along the S from its top; the amber one (top right) comes last
const ORDER = [[2, 0], [1, 0], [0, 1], [1, 2], [2, 2], [3, 3], [2, 4], [1, 4], [0, 4]]
const AMBER = [3, 0]
const WHITE = ['#fff', '#d9e4ff', '#7d9cf0']
const ORANGE = ['#ffb547', '#ffd58f', '#e8902a']
const at = ([col, row]: number[]) => [X0 + col * STEP, Y0 + row * PITCH]
const shelfY = (i: number) => Y0 + i * PITCH + CELL + 0.4
// puffs of dust from under the amber carton's two bottom corners: side, how far out, how far up, size
const DUST = [[-1, 4.5, -2.2, 0.7], [-1, 6.5, -0.6, 0.9], [-1, 3, -3.4, 0.7], [1, 4.5, -2.2, 0.7], [1, 6.5, -0.6, 0.9], [1, 3, -3.4, 0.7]]
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const SPEED = 1.35 // the reel's timeline, played faster
const T = { posts: 0.35, shelves: 0.7, braces: 1.25, boxes: 1.35, place: 2.0, turn: 2.6, turnFor: 1.1, solid: 3.5, fill: 3.8, fall: 4.55, fallFor: 0.44, sweep: 5.25 }
const LAND = T.fall + T.fallFor
const END = T.sweep + 1.1
const D = 20 // the rack's depth, seen only in the blueprint
const ABOVE = 80 // room above the tile, in logo units, for the amber carton's fall

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const span = (t: number, t0: number, d: number) => clamp((t - t0) / d)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
const out = (k: number) => 1 - Math.pow(1 - k, 3)
const back = (k: number, s = 1.2) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2)
const rad = (d: number) => (d * Math.PI) / 180

type Vec = [number, number, number]
type Seg = { a: Vec; b: Vec; t0: number; dur: number; kind: 'line' | 'back' | 'brace' | 'box' | 'place'; box?: number }
// the drawing, as line segments with when each starts and how long it takes
const SEGS: Seg[] = []
;[[20.6, 0], [79.4, 0], [20.6, D], [79.4, D]].forEach(([x, z], k) =>
  SEGS.push({ a: [x, POST_TOP, z], b: [x, POST_BOTTOM, z], t0: T.posts + k * 0.08, dur: 0.5, kind: z ? 'back' : 'line' }),
)
for (let i = 0; i < 5; i++) {
  const y = shelfY(i) + 0.2 // the shelf's top: the cartons stand on it
  const t0 = T.shelves + i * 0.12
  SEGS.push({ a: [20.5, y, 0], b: [79.5, y, 0], t0, dur: 0.35, kind: 'line' })
  SEGS.push({ a: [20.5, y, 0], b: [20.5, y, D], t0: t0 + 0.03, dur: 0.2, kind: 'line' })
  SEGS.push({ a: [79.5, y, 0], b: [79.5, y, D], t0: t0 + 0.03, dur: 0.2, kind: 'line' })
  SEGS.push({ a: [20.5, y, D], b: [79.5, y, D], t0: t0 + 0.06, dur: 0.35, kind: 'back' })
}
;[20.6, 79.4].forEach((x) => {
  SEGS.push({ a: [x, POST_TOP, 0], b: [x, POST_BOTTOM, D], t0: T.braces, dur: 0.4, kind: 'brace' })
  SEGS.push({ a: [x, POST_TOP, D], b: [x, POST_BOTTOM, 0], t0: T.braces + 0.05, dur: 0.4, kind: 'brace' })
})
function cube([x, y]: number[], t0: number, kind: Seg['kind'], box?: number) {
  const z0 = (D - CELL) / 2
  const v = (i: number): Vec => [x + (i & 1 ? CELL : 0), y + (i & 2 ? CELL : 0), z0 + (i & 4 ? CELL : 0)]
  const edges = [[0, 1], [2, 3], [0, 2], [1, 3], [4, 5], [6, 7], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  edges.forEach(([a, b]) => SEGS.push({ a: v(a), b: v(b), t0, dur: 0.3, kind, box }))
}
ORDER.forEach((p, k) => cube(at(p), T.boxes + k * 0.07, 'box', k))
cube(at(AMBER), T.place, 'place')

// rotate about the rack's middle, then look straight on (no perspective, so the front view is exactly the logo)
function project([x, y, z]: Vec, yaw: number, pitch: number, scale: number) {
  x -= 50
  y -= 50
  z -= D / 2
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw)
  const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw)
  return [50 + x1 * scale, 50 + (y * Math.cos(pitch) - z1 * Math.sin(pitch)) * scale]
}

function drawCarton(ctx: CanvasRenderingContext2D, x: number, y: number, [body, lid, tape] = WHITE) {
  const h = CELL * 0.34
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.roundRect(x, y, CELL, CELL, 2)
  ctx.fill()
  ctx.fillStyle = lid
  ctx.beginPath()
  ctx.moveTo(x, y + h)
  ctx.lineTo(x, y + 2)
  ctx.quadraticCurveTo(x, y, x + 2, y)
  ctx.lineTo(x + CELL - 2, y)
  ctx.quadraticCurveTo(x + CELL, y, x + CELL, y + 2)
  ctx.lineTo(x + CELL, y + h)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = tape
  ctx.fillRect(x + CELL * 0.41, y, CELL * 0.18, h)
}

// one frame at time t (the reel's seconds), in logo units; px is one CSS pixel in them, for line widths
function drawBlueprint(ctx: CanvasRenderingContext2D, t: number, px: number) {
  const k = inOut(span(t, T.turn, T.turnFor)) // blueprint 0 .. logo 1
  const yaw = rad(mix(28, 0, k))
  const pitch = rad(mix(20, 0, k))
  const scale = mix(1.05, 1, k)
  const logoA = span(t, T.turn + 0.3, 0.8) // the logo's colours coming in
  const gridA = 1 - span(t, T.turn, 0.7)
  const solid = span(t, T.solid, 0.5) // the drawn rack becoming the logo's
  const p = span(t, LAND, 0.4)
  const dip = p <= 0 || p >= 1 ? 0 : 0.8 * Math.sin(p * Math.PI) * (1 - p * 0.6)
  const pill = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }

  // the sheet: a blueprint, rounding into the tile
  const grow = out(span(t, 0, 0.5))
  const hs = 50 * mix(0.96, 1, grow)
  const sheet = () => {
    ctx.beginPath()
    ctx.roundRect(50 - hs, 50 - hs, hs * 2, hs * 2, mix(6, 24, k))
  }
  ctx.globalAlpha = grow
  if (logoA < 1) {
    const g = ctx.createLinearGradient(0, 0, 0, 100)
    g.addColorStop(0, '#16468f')
    g.addColorStop(1, '#0d2c66')
    ctx.fillStyle = g
    sheet()
    ctx.fill()
  }
  if (logoA > 0) {
    ctx.globalAlpha = logoA
    const g = ctx.createLinearGradient(0, 0, 100, 100)
    g.addColorStop(0, '#5a96ff')
    g.addColorStop(0.55, '#2f5fe0')
    g.addColorStop(1, '#3b2fc9')
    ctx.fillStyle = g
    sheet()
    ctx.fill()
    const s = ctx.createLinearGradient(0, 0, 0, 100)
    s.addColorStop(0, 'rgba(255,255,255,.2)')
    s.addColorStop(0.5, 'rgba(255,255,255,0)')
    ctx.fillStyle = s
    sheet()
    ctx.fill()
  }
  ctx.globalAlpha = 1

  ctx.save()
  sheet()
  ctx.clip()

  // the grid, drawn in from the left
  if (gridA > 0) {
    const reveal = out(span(t, 0.05, 0.6)) * 100
    ctx.lineWidth = 0.7 * px
    for (let x = 5; x < 100 && x <= reveal; x += 5) {
      ctx.strokeStyle = `rgba(190,215,255,${(x % 25 ? 0.12 : 0.26) * gridA})`
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 100)
      ctx.stroke()
    }
    for (let y = 5; y < 100; y += 5) {
      ctx.strokeStyle = `rgba(190,215,255,${(y % 25 ? 0.12 : 0.26) * gridA})`
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(reveal, y)
      ctx.stroke()
    }
  }

  // the logo's own rack, solid, as the drawing turns into it
  if (solid > 0) {
    ctx.globalAlpha = 0.55 * solid
    ctx.fillStyle = '#fff'
    pill(19.5, POST_TOP, 2.2, POST_BOTTOM - POST_TOP, 1.1)
    pill(78.3, POST_TOP, 2.2, POST_BOTTOM - POST_TOP, 1.1)
    for (let i = 0; i < 5; i++) pill(20.5, shelfY(i) + (i === 0 ? dip : 0), 59, 1.7, 0.85)
    ctx.globalAlpha = 1
  }

  // the drawing, with a bright point (the pen) at the end of each line being drawn
  const fillOf = (n: number) => span(t, T.fill + n * 0.07, 0.45)
  const heads: number[][] = []
  ctx.lineCap = 'round'
  ctx.lineWidth = 1.1 * px
  for (const s of SEGS) {
    const q = span(t, s.t0, s.dur)
    if (q <= 0) continue
    let a = { line: 0.95, back: 0.45, brace: 0.3, box: 0.8, place: 0.9 }[s.kind]
    if (s.kind === 'box') a *= 1 - span(fillOf(s.box!), 0, 0.5)
    else if (s.kind === 'place') a *= 1 - span(t, LAND - 0.08, 0.12)
    else a *= 1 - solid
    if (a <= 0.003) continue
    const A = project(s.a, yaw, pitch, scale)
    const B = project(s.b, yaw, pitch, scale)
    const e = out(q)
    const end = [mix(A[0], B[0], e), mix(A[1], B[1], e)]
    ctx.strokeStyle = s.kind === 'place' ? `rgba(255,213,143,${a})` : `rgba(214,230,255,${a})`
    ctx.setLineDash(s.kind === 'place' ? [1.2, 1] : [])
    ctx.beginPath()
    ctx.moveTo(A[0], A[1])
    ctx.lineTo(end[0], end[1])
    ctx.stroke()
    if (q < 1 && s.kind !== 'box') heads.push(end)
  }
  ctx.setLineDash([])
  for (const [x, y] of heads) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 3)
    g.addColorStop(0, 'rgba(255,255,255,.95)')
    g.addColorStop(0.25, 'rgba(160,200,255,.6)')
    g.addColorStop(1, 'rgba(160,200,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - 3, y - 3, 6, 6)
  }

  // the white cartons settle onto their shelves along the S
  ORDER.forEach((pl, n) => {
    const f = fillOf(n)
    if (f <= 0) return
    const [x, y0] = at(pl)
    const y = y0 + (pl[1] === 0 ? dip : 0)
    const e = back(f)
    const sc = mix(0.78, 1, e)
    ctx.save()
    ctx.globalAlpha = clamp(f * 2)
    ctx.translate(x + CELL / 2, y + CELL + mix(-5, 0, e))
    ctx.scale(sc, sc)
    ctx.translate(-(x + CELL / 2), -(y + CELL))
    drawCarton(ctx, x, y)
    ctx.restore()
  })

  // dust from under the amber carton's corners as it lands
  const [ax, ay0] = at(AMBER)
  const ay = ay0 + dip
  const puff = span(t, LAND, 0.6)
  if (puff > 0 && puff < 1) {
    const e = 1 - Math.pow(1 - puff, 2.2)
    ctx.fillStyle = `rgba(255,255,255,${puff < 0.15 ? (puff / 0.15) * 0.85 : 0.85 * (1 - (puff - 0.15) / 0.85)})`
    DUST.forEach(([side, dx, dy, r]) => {
      ctx.beginPath()
      ctx.arc((side < 0 ? ax + 0.8 : ax + CELL - 0.8) + side * dx * e, ay + CELL - 0.6 + dy * e, r * mix(1, 0.3, e), 0, Math.PI * 2)
      ctx.fill()
    })
  }

  // the band of light, crossing the tile once
  const sw = span(t, T.sweep, 1.1)
  if (sw > 0 && sw < 1) {
    ctx.save()
    ctx.translate(50, 50)
    ctx.rotate(rad(24))
    ctx.translate(-50 + inOut(sw) * 280, -50)
    const g = ctx.createLinearGradient(-80, 0, -46, 0)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.5, 'rgba(255,255,255,.26)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.globalAlpha = sw < 0.75 ? 1 : 1 - (sw - 0.75) / 0.25
    ctx.fillStyle = g
    ctx.fillRect(-80, -40, 34, 180)
    ctx.restore()
  }
  ctx.restore() // the sheet's clip

  // the amber carton falls in from above the tile and glows as it lands (a gradient: Safari has no canvas blur)
  const glow = span(t, LAND, 0.9)
  if (glow > 0 && glow < 1) {
    const cx = ax + CELL / 2
    const cy = ay + CELL / 2
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, CELL * 1.1)
    g.addColorStop(0, `rgba(255,181,71,${glow < 0.2 ? (glow / 0.2) * 0.85 : 0.85 * (1 - (glow - 0.2) / 0.8)})`)
    g.addColorStop(1, 'rgba(255,181,71,0)')
    ctx.fillStyle = g
    ctx.fillRect(cx - CELL * 1.1, cy - CELL * 1.1, CELL * 2.2, CELL * 2.2)
  }
  const fall = span(t, T.fall, T.fallFor)
  if (fall > 0) {
    ctx.save()
    ctx.globalAlpha = clamp(fall * 5)
    ctx.translate(0, -62 * (1 - Math.pow(fall, 2.2)))
    if (fall < 1) {
      const trail = fall < 0.3 ? fall / 0.3 : 1 - (fall - 0.3) / 0.7
      ;[[ax + 2, ay - 15, 13], [ax + CELL - 3.2, ay - 11, 9]].forEach(([x, y, h]) => {
        const g = ctx.createLinearGradient(0, y + h, 0, y)
        g.addColorStop(0, `rgba(255,213,143,${0.9 * trail})`)
        g.addColorStop(1, 'rgba(255,213,143,0)')
        ctx.fillStyle = g
        pill(x, y, 1.2, h, 0.6)
      })
    }
    const sq = span(t, LAND, 0.42)
    const e = sq > 0 ? back(sq, 1.5) : 0
    ctx.translate(ax + CELL / 2, ay + CELL)
    if (fall >= 1) ctx.scale(mix(1.1, 1, e), mix(0.86, 1, e))
    ctx.translate(-(ax + CELL / 2), -(ay + CELL))
    drawCarton(ctx, ax, ay, ORANGE)
    ctx.restore()
  }
}

export default function LogoIntro() {
  const ref = useRef<HTMLCanvasElement>(null)
  // when it has played (or at reduced motion), the logo itself takes the canvas's place
  const [done, setDone] = useState(reduced)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const size = canvas.parentElement!.clientWidth // the tile, in CSS pixels
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(size * dpr)
    canvas.height = Math.round(size * (1 + ABOVE / 100) * dpr)
    const ctx = canvas.getContext('2d')!
    const unit = (size * dpr) / 100
    let raf = 0
    let start: number | undefined
    const tick = (now: number) => {
      start ??= now
      const t = ((now - start) / 1000) * SPEED
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(unit, 0, 0, unit, 0, ABOVE * unit)
      drawBlueprint(ctx, Math.min(t, END), 100 / size)
      if (t < END) raf = requestAnimationFrame(tick)
      else setDone(true)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className="lp-logo" aria-hidden="true">
      {done ? <img src="/logo.svg" alt="" /> : <canvas ref={ref} className="lp-logo-canvas" style={{ height: `${100 + ABOVE}%` }} />}
    </div>
  )
}
