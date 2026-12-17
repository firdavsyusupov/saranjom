// The not-found page's picture (pages/NotFound.tsx): a rack whose cartons spell 404. The last one, amber,
// flies in, misses its place and lands on the floor; tapped, all of them move over into our logo and it drops
// into place. The rack turns a little after the pointer. At reduced motion each state is shown at once.
import { AMBER, BEAM, back, camera, CARTON, CELL, clamp, drawBox, drawLogo, drawPlace, drawShadow, drawTile, fit, inOut, LAST, mix, ORANGE, out, PITCH, PLACES, POST, reduced, span, STEP, type Paint } from './rack'

const DIGITS: Record<string, string[]> = { 4: ['x.x', 'x.x', 'xxx', '..x', '..x'], 0: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'] }
// in cartons: the step between places and between shelves, a digit's bay, the rack's width, depth and top
const SX = STEP / CELL
const SY = PITCH / CELL
const BAY = 3 * SX + 0.42
const W = 3 * BAY
const DEEP = 1.35
const TOP = 6.75
const FLOOR = -0.62
const LOGO = 100 / CELL // the logo's width
const MID = 3.13 // the height of the logo's middle
const placeX = (col: number) => (col - 1.5) * SX - 0.5 // the logo's places, about its middle

type Carton = { x: number; row: number; order: number; to?: number[] }
function cartons() {
  const all: Carton[] = []
  ;[...'404'].forEach((d, bay) =>
    DIGITS[d].forEach((cells, row) =>
      [...cells].forEach((c, col) => {
        if (c === 'x') all.push({ x: -W / 2 + bay * BAY + 0.36 + col * SX, row, order: bay * 9 + col * 2 + (4 - row) * 1.5 })
      }),
    ),
  )
  const last = all.splice(all.findIndex((c) => c.row === 4 && c.x > W / 2 - 1.6), 1)[0]
  // the nearest carton goes to each place of the logo; the ones left over fly off
  for (const [col, row] of PLACES) {
    const far = (c: Carton) => Math.hypot(c.x - placeX(col), (c.row - row) * SY)
    all.filter((c) => !c.to).sort((a, b) => far(a) - far(b))[0].to = [placeX(col), row]
  }
  return { all, last }
}

const LANDED = 2.75 // the amber carton lies still: it can speak
const REST = [W / 2 + 1.35, FLOOR]
const PLACED = 1.68 // after the tap, the amber carton reaches its place
const END = 3.4

const blend = (a: string, b: string, k: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('')

export type LostRack = { dark: boolean; tap: () => void; hop: () => void; stop: () => void }

// `hit` is the button laid over the amber carton, `bubble` gives its speech bubble while it is shown
export function lostRack(canvas: HTMLCanvasElement, hit: HTMLElement, on: { bubble: () => HTMLElement | null; landed: () => void; placed: () => void }): LostRack {
  const still = reduced()
  const { all, last } = cartons()
  const pointer = { x: 0, y: 0 } // -1..1 over the window
  let t = still ? 60 : 0 // since the page opened
  let m = -1 // since the tap
  let talk = 9 // since it last spoke
  let landed = false
  let placed = false
  let yaw = -20
  let pitch = 13
  const sheet = document.createElement('canvas')
  let drawn = ''
  let raf = 0
  let before = performance.now()

  function draw(dt: number) {
    t += dt
    talk += dt
    if (m >= 0) m += dt
    if (!landed && t > LANDED) {
      landed = true
      on.landed()
    }
    if (!placed && m > 1.8) {
      placed = true
      on.placed()
    }
    const { ctx, w, h } = fit(canvas)
    const k = m < 0 ? 0 : inOut(span(m, 0.15, 1.2)) // 404 .. the logo
    const ease = k ? 0.2 : 0.06
    yaw += ((-19 + pointer.x * 7 + (still ? 0 : Math.sin(t * 0.5) * 2)) * (1 - k) - yaw) * ease
    pitch += ((13 - pointer.y * 3) * (1 - k) - pitch) * ease

    // the bubble's room: beside the rack, or under it where the page is narrow
    const beside = w >= 1000
    const under = beside ? 0 : 128
    const aside = beside ? Math.min(150, w * 0.11) : 0
    const s404 = Math.min((w - 24) / (W + 4.6), (h - 24 - under) / 9.9, 68)
    const s = mix(s404, Math.min(34, (h - 40) / 13), k)
    const ox = w / 2 - (0.9 * s + aside) * (1 - k)
    const oy = h / 2 - mix(0.62 * s + under / 2, 4, k) // the carton on the floor is nearer, so lower: room for it
    const cam = camera(yaw, pitch, s, ox, oy, MID, 0.022 * (1 - k))
    const tileW = LOGO * s

    const bubble = on.bubble()
    if (bubble) {
      // placed by a camera that stands still, so the words don't sway with the rack
      const c = camera(-19, 13, s, ox, oy, MID)
      const [x, top] = c(REST[0] + 0.5, FLOOR + 1, 0.7)
      const low = c(REST[0] + 0.5, FLOOR, 1.2)[1]
      const left = beside ? Math.min(x - 46, w - bubble.offsetWidth - 16) : clamp(x - bubble.offsetWidth + 50, 16, w - bubble.offsetWidth - 16)
      bubble.classList.toggle('is-under', !beside)
      bubble.style.left = `${left}px`
      bubble.style.top = `${beside ? top - s * 0.85 - bubble.offsetHeight : low + 20}px`
      bubble.style.setProperty('--tail', `${x - left}px`)
    }

    const grow = (n: number) => out(span(t, n * 0.07, 0.5))
    drawShadow(ctx, cam(0, FLOOR, 0.6), (W / 2 + 1) * s, 1.5 * s, (self.dark ? 0.5 : 0.2) * (1 - k) * grow(2))
    const tile = span(m, 0.75, 0.6)
    if (tile > 0) {
      ctx.save()
      ctx.globalAlpha = tile
      ctx.translate(ox - tileW / 2, oy - tileW / 2)
      ctx.scale(tileW / 100, tileW / 100)
      drawTile(ctx)
      ctx.restore()
    }

    // the rack: its posts close in on the logo's two, its metal turns the logo's pale blue
    const metal = (p: Paint) => (k < 0.02 ? p : p.map(([c]) => [blend(c, '#a5bdf2', k)]))
    const posts = [-W / 2 - 0.1, -W / 2 + BAY - 0.05, -W / 2 + 2 * BAY, W / 2 + 0.06].map((x, i) => mix(x, i < 2 ? -2.91 : 2.7, k))
    const foot = mix(FLOOR, -0.45, k)
    const post = (z: number) => posts.forEach((x, i) => drawBox(ctx, cam, [x, foot, z], [0.21, (TOP - FLOOR) * grow(i), 0.21], metal(POST)))
    post(-0.12)
    for (let row = 4; row >= 0; row--) {
      const y = (4 - row) * SY
      const g = grow(8 - row)
      if (g > 0) drawBox(ctx, cam, [posts[0] + 0.1, y - 0.2, 0], [(posts[3] - posts[0]) * g, 0.17, DEEP], metal(BEAM))
      if (m < 0 || k >= 1) {
        // the far ones first: the nearer ones cover them
        const here = all.flatMap((c) => (k < 1 ? (c.row === row ? [{ ...c }] : []) : c.to?.[1] === row ? [{ ...c, x: c.to[0] }] : []))
        here.sort((a, b) => (yaw < 0 ? b.x - a.x : a.x - b.x))
        for (const c of here) {
          const q = span(t, 0.6 + c.order * 0.028, 0.42)
          ctx.globalAlpha = clamp(q * 4)
          if (q > 0) drawBox(ctx, cam, [c.x, y + 2.4 * (1 - q) * (1 - q), 0.17], [1, 1, 1], CARTON)
          ctx.globalAlpha = 1
        }
      }
      if (row === 4 && m < 0 && t > 1.9) drawPlace(ctx, cam, [last.x, 0, 0.17], self.dark ? '#ffc469' : ORANGE[2], still ? 0 : t * 8)
    }
    post(DEEP - 0.05)
    if (m >= 0 && k < 1) {
      for (const c of all) {
        const q = inOut(span(m, 0.1 + c.order * 0.012, 0.8))
        const y = (4 - c.row) * SY
        if (c.to) {
          const arc = Math.sin(q * Math.PI)
          drawBox(ctx, cam, [mix(c.x, c.to[0], q), mix(y, (4 - c.to[1]) * SY, q) + arc * 0.7, 0.17 + arc * 2.2], [1, 1, 1], CARTON, arc * 0.25 * Math.sign(c.x - c.to[0]))
        } else if (q < 1) {
          ctx.globalAlpha = 1 - q
          drawBox(ctx, cam, [c.x * (1 + q * 0.6), y + q * 3, 0.17 + q * 4], [1, 1, 1], CARTON, q * 1.2 * Math.sign(c.x), 1 - q * 0.5)
          ctx.globalAlpha = 1
        }
      }
    }

    if (t > 1.5) {
      let [x, y, z, roll, tall] = [REST[0], REST[1], 0.17, 0, 1]
      if (m < 0) {
        const come = span(t, 1.5, 0.45) // in from the right, to the edge of its place
        const fall = span(t, 1.95, 0.55) // and off it, to the floor
        if (come < 1) {
          x = mix(W / 2 + 4.5, W / 2 + 0.25, come)
          y = mix(4.2, 0.15, come * come)
          roll = (1 - come) * 2.2
        } else {
          x = mix(W / 2 + 0.25, REST[0], out(fall))
          y = mix(0.15, REST[1], fall) + Math.sin(fall * Math.PI) * 1.1 + Math.sin(span(t, 2.5, 0.3) * Math.PI) * 0.22
          roll = -fall * Math.PI * 2
        }
        // a hop as it starts to speak, then now and again
        const hop = still ? 0 : talk < 0.45 ? talk / 0.45 : t < 8 ? 0 : span((t - 8) % 3.4, 0, 0.5)
        y += Math.sin(hop * Math.PI) * 0.45
        roll += Math.sin(hop * Math.PI * 2) * 0.09
        drawShadow(ctx, cam(x + 0.5, FLOOR, 0.7), s, s * 0.35, 0.4)
      } else {
        const go = inOut(span(m, 0, 1.25)) // up over its place
        const drop = span(m, PLACED - 0.38, 0.38)
        const top = (4 - LAST[1]) * SY
        x = mix(REST[0], placeX(LAST[0]), go)
        y = mix(mix(REST[1], top + 3.6, go), top, drop * drop)
        z = 0.17 + Math.sin(go * Math.PI) * 2.4
        roll = go * Math.PI * 2
        if (m > PLACED) tall = mix(0.88, 1, back(span(m, PLACED, 0.4), 1.5))
        glow(ctx, cam(x + 0.5, y + 0.5, 1.17), s * 1.5, span(m, PLACED, 0.9))
      }
      drawBox(ctx, cam, [x, y, z], [1, tall, 1], AMBER, roll)
      const [cx, cy] = cam(x + 0.5, y + 0.5, z + 0.5)
      hit.style.transform = `translate(${cx}px, ${cy}px)`
    }
    // and the drawing settles into the logo itself
    const end = span(m, 1.95, 0.35)
    if (end > 0) {
      // drawn aside first, so it fades in as one picture: layer by layer, the cartons would go dim on the way
      sheet.width = sheet.height = Math.ceil(tileW * (devicePixelRatio || 1))
      const pen = sheet.getContext('2d')!
      pen.scale(sheet.width / 100, sheet.width / 100)
      drawLogo(pen)
      ctx.globalAlpha = end
      ctx.drawImage(sheet, w / 2 - tileW / 2, oy - tileW / 2, tileW, tileW)
      ctx.globalAlpha = 1
    }
  }

  const self: LostRack = {
    dark: true,
    tap() {
      if (m >= 0) return
      m = still ? END : 0
      t = Math.max(t, 60) // tapped before everything was in place: no matter
    },
    hop: () => void (talk = 0),
    stop() {
      cancelAnimationFrame(raf)
      removeEventListener('pointermove', move)
    },
  }
  const move = (e: PointerEvent) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1
    pointer.y = (e.clientY / innerHeight) * 2 - 1
  }
  addEventListener('pointermove', move)
  const tick = (now: number) => {
    // once it is the logo it stands still: drawn again only when the window changes size
    const size = `${canvas.clientWidth} ${canvas.clientHeight}`
    if (m <= END || size !== drawn) draw(Math.min(0.05, (now - before) / 1000)) // a tab left in the background goes on from where it was
    drawn = size
    before = now
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
  return self
}

// a flash of amber as the carton lands (a gradient: Safari has no canvas blur)
function glow(ctx: CanvasRenderingContext2D, [x, y]: number[], r: number, k: number) {
  if (k <= 0 || k >= 1) return
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(255,181,71,${k < 0.2 ? k * 4 : 1 - k})`)
  g.addColorStop(1, 'rgba(255,181,71,0)')
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}
