// Drawing the logo's rack and cartons on a canvas, for the pictures on the error pages (lostRack.ts,
// ShelfPicture.tsx) and the landing page's animation (LogoIntro.tsx): flat, in the logo's own units, and in
// 3D. These pictures are the logo, so their colours live here, as they do in logo.svg, not in the look tokens.

// the logo's layout, in its units (the tile is 0..100): keep it in step with public/logo.svg
export const CELL = 10.5
export const STEP = CELL + 3
export const PITCH = 14
export const X0 = 24.5
export const Y0 = 16
// the places of the white cartons (column, row), in the order they go in, along the S; the amber one comes last
export const PLACES = [[2, 0], [1, 0], [0, 1], [1, 2], [2, 2], [3, 3], [2, 4], [1, 4], [0, 4]]
export const LAST = [3, 0]

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const span = (t: number, t0: number, d: number) => clamp((t - t0) / d)
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
export const out = (k: number) => 1 - Math.pow(1 - k, 3)
export const back = (k: number, s = 1.2) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2)
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

type Ctx = CanvasRenderingContext2D

// the canvas at the screen's own resolution, cleared, in CSS pixels
export function fit(canvas: HTMLCanvasElement) {
  const dpr = window.devicePixelRatio || 1
  const [w, h] = [canvas.clientWidth, canvas.clientHeight]
  const [pw, ph] = [Math.round(w * dpr), Math.round(h * dpr)]
  if (canvas.width !== pw || canvas.height !== ph) [canvas.width, canvas.height] = [pw, ph]
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  return { ctx, w, h }
}

/* ---- flat ---- */

// body, lid, tape
export const WHITE = ['#fff', '#d9e4ff', '#7d9cf0']
export const ORANGE = ['#ffb547', '#ffd58f', '#e8902a']

export function pill(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

export function drawCarton(ctx: Ctx, x: number, y: number, [body, lid, tape] = WHITE) {
  const h = CELL * 0.34
  ctx.fillStyle = body
  pill(ctx, x, y, CELL, CELL, 2)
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

export function drawTile(ctx: Ctx) {
  const g = ctx.createLinearGradient(0, 0, 100, 100)
  g.addColorStop(0, '#5a96ff')
  g.addColorStop(0.55, '#2f5fe0')
  g.addColorStop(1, '#3b2fc9')
  ctx.fillStyle = g
  pill(ctx, 0, 0, 100, 100, 24)
  const s = ctx.createLinearGradient(0, 0, 0, 50)
  s.addColorStop(0, 'rgba(255,255,255,.2)')
  s.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = s
  pill(ctx, 0, 0, 100, 100, 24)
}

// the whole logo, as in logo.svg
export function drawLogo(ctx: Ctx) {
  drawTile(ctx)
  ctx.fillStyle = 'rgba(255,255,255,.55)'
  pill(ctx, 19.5, 12, 2.2, 75.6, 1.1)
  pill(ctx, 78.3, 12, 2.2, 75.6, 1.1)
  for (let i = 0; i < 5; i++) pill(ctx, 20.5, Y0 + CELL + 0.4 + i * PITCH, 59, 1.7, 0.85)
  for (const [c, r] of PLACES) drawCarton(ctx, X0 + c * STEP, Y0 + r * PITCH)
  drawCarton(ctx, X0 + LAST[0] * STEP, Y0 + LAST[1] * PITCH, ORANGE)
}

/* ---- 3D: one carton is 1 x 1 x 1, y goes up, z comes toward you ---- */

// the colours of a box's front, side and top: [body], or [body, lid, tape] for a carton
export type Paint = string[][]
export const CARTON: Paint = [WHITE, ['#bccdf8', '#a5baf2', '#6684dc'], ['#eaf0ff', '#eaf0ff', '#9db5f6']]
export const AMBER: Paint = [ORANGE, ['#dd8f24', '#eab15c', '#c27318'], ['#ffe2ad', '#ffe2ad', '#f0a040']]
export const FADED: Paint = [['#8fa0c4', '#7f92ba', '#6679a6'], ['#6f81aa', '#6579a4', '#566a98'], ['#9babcc', '#9babcc', '#7a8cb6']]
export const POST: Paint = [['#3f74f0'], ['#2750c4'], ['#86a9ff']]
export const BEAM: Paint = [['#86a9ff'], ['#5c83ea'], ['#b9ccff']]

export type Point = [number, number]
export type Camera = (x: number, y: number, z: number) => Point

// yaw and pitch in degrees; s is pixels per carton; the point (0, cy, 0) is seen at (ox, oy); k is the perspective
export function camera(yaw: number, pitch: number, s: number, ox: number, oy: number, cy: number, k = 0.022): Camera {
  const [a, b] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180]
  const [sa, ca, sb, cb] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)]
  return (x, y, z) => {
    const y1 = y - cy
    const x1 = x * ca + z * sa
    const z1 = -x * sa + z * ca
    const f = s / (1 - (z1 * cb + y1 * sb) * k)
    return [ox + x1 * f, oy - (y1 * cb - z1 * sb) * f]
  }
}

function quad(ctx: Ctx, at: (u: number, v: number) => Point, u0: number, v0: number, u1: number, v1: number, color: string, round = 0) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(...at(u0, v0))
  ctx.lineTo(...at(u1, v0))
  ctx.lineTo(...at(u1, v1))
  ctx.lineTo(...at(u0, v1))
  ctx.closePath()
  ctx.fill()
  if (!round) return
  ctx.strokeStyle = color
  ctx.lineWidth = round
  ctx.lineJoin = 'round'
  ctx.stroke()
}

// The sides one can see of a box whose left, bottom, back corner is at x, y, z. `roll` turns it about its
// middle, `size` shrinks it there.
export function drawBox(ctx: Ctx, cam: Camera, [x, y, z]: number[], [w, h, d]: number[], [front, side, top]: Paint, roll = 0, size = 1) {
  const at: Camera = (px, py, pz) => {
    if (!roll && size === 1) return cam(px, py, pz)
    const [mx, my, mz] = [x + w / 2, y + h / 2, z + d / 2]
    const [a, b] = [(px - mx) * size, (py - my) * size]
    return cam(mx + a * Math.cos(roll) - b * Math.sin(roll), my + a * Math.sin(roll) + b * Math.cos(roll), mz + (pz - mz) * size)
  }
  const [X, Y, Z] = [x + w, y + h, z + d]
  // each side as a map from its own (0..1, 0..1), seen from outside, v going down
  const sides: [string[], (u: number, v: number) => Point, boolean][] = [
    [front, (u, v) => at(x + u * w, Y - v * h, Z), true],
    [front, (u, v) => at(X - u * w, Y - v * h, z), true],
    [side, (u, v) => at(X, Y - v * h, Z - u * d), true],
    [side, (u, v) => at(x, Y - v * h, z + u * d), true],
    [top, (u, v) => at(x + u * w, Y, z + v * d), false],
    [side, (u, v) => at(x + u * w, y, Z - v * d), false],
  ]
  for (const [[body, lid, tape], P, upright] of sides) {
    const [a, b, c] = [P(0, 0), P(1, 0), P(0, 1)]
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if (area <= 0.5) continue // turned away
    // a stroke of the same colour rounds the corners, so the side is drawn in by half its width
    const r = lid ? Math.min(4, Math.sqrt(area) * 0.09) : 0.6
    const iu = Math.min(0.45, r / 2 / Math.hypot(b[0] - a[0], b[1] - a[1]))
    const iv = Math.min(0.45, r / 2 / Math.hypot(c[0] - a[0], c[1] - a[1]))
    quad(ctx, P, iu, iv, 1 - iu, 1 - iv, body, r)
    if (!lid) continue
    if (upright) quad(ctx, P, iu, iv, 1 - iu, 0.34, lid, r)
    quad(ctx, P, 0.41, 0, 0.59, upright ? 0.34 : 1, tape)
  }
}

// an empty place: the dashed outline of a carton
export function drawPlace(ctx: Ctx, cam: Camera, [x, y, z]: number[], color: string, shift = 0) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.6
  ctx.setLineDash([5, 4])
  ctx.lineDashOffset = -shift
  const v = (i: number) => cam(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))
  for (const [a, b] of [[0, 1], [2, 3], [0, 2], [1, 3], [4, 5], [6, 7], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) {
    ctx.globalAlpha = a < 4 && b < 4 ? 0.4 : 1
    ctx.beginPath()
    ctx.moveTo(...v(a))
    ctx.lineTo(...v(b))
    ctx.stroke()
  }
  ctx.restore()
}

export function drawShadow(ctx: Ctx, [x, y]: Point, rx: number, ry: number, alpha: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, ry / rx)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
  g.addColorStop(0, `rgba(8,14,34,${alpha})`)
  g.addColorStop(1, 'rgba(8,14,34,0)')
  ctx.fillStyle = g
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2)
  ctx.restore()
}
