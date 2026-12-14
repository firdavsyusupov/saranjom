// Takes the README's screenshots, the landing page's pictures and its link preview. Run by
// scripts/screenshots.sh, which starts the app with a freshly seeded demo company:
// node e2e/screenshots.mjs <app address> <README folder> <landing folder (frontend/public)>
import { chromium } from '@playwright/test'

const [app, out, site] = process.argv.slice(2)
const browser = await chromium.launch()
// twice the pixels, so the pictures stay sharp on the screens most people read GitHub on
const page = await browser.newPage({
  baseURL: app,
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  timezoneId: 'Asia/Tashkent',
})

const login = await page.request.post('/api/v1/auth/login', {
  data: { login: 'demo', password: process.env.DEMO_PASSWORD ?? 'demo-12345' },
})
if (!login.ok()) throw new Error(`demo login: ${login.status()}`)
const orders = await (await page.request.get('/api/v1/orders?status=confirmed&limit=1')).json()

// the look, language and open sidebar are what the app remembers in the browser
const prefs = (p, look = 'glass', dock = 'open') =>
  p.addInitScript(([l, d]) => {
    localStorage.setItem('look', l)
    localStorage.setItem('lang', 'uz')
    localStorage.setItem('dock', d)
  }, [look, dock])

async function open(p, path) {
  await p.goto(path, { waitUntil: 'networkidle' })
  await p.evaluate(() => document.fonts.ready)
  // entrance animations finish
  await p.waitForTimeout(800)
}

async function shot(name, path, look = 'glass') {
  await prefs(page, look)
  await open(page, path)
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 82 })
  console.log(`${name}.jpg`)
}

await shot('dashboard', '/')
await shot('order', `/orders/${orders.items[0].id}`)
await shot('debts', '/debts')
await shot('tasks', '/tasks')
await shot('customers-light', '/customers', 'light')
await shot('cash', '/cash')
await shot('profit', '/profit')
await shot('sales-report', '/orders/report')
// a count under way: the first products typed in, two of them off
const warehouse = (await (await page.request.get('/api/v1/warehouses')).json()).find(w => w.is_default)
const stock = await (await page.request.get(`/api/v1/stock?warehouse_id=${warehouse.id}&limit=8`)).json()
const typed = Object.fromEntries(
  stock.items.map((r, i) => [r.product_id, String(Number(r.quantities[warehouse.id] ?? 0) + ({ 2: -3, 5: 2 }[i] ?? 0))]),
)
await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [`stock-count:${warehouse.id}`, JSON.stringify(typed)])
await shot('stock-count', `/stock/count?warehouse=${warehouse.id}`)

// The landing page's pictures (frontend/public/shots): a smaller window with the dock folded, so the
// page fills the picture and stays readable at the landing page's width (1120×700, one pixel per CSS
// pixel, drawn at twice that), and a phone-sized one of each, since most visitors come on a phone.
const wide = await browser.newPage({ baseURL: app, viewport: { width: 1120, height: 700 }, deviceScaleFactor: 2, timezoneId: 'Asia/Tashkent' })
const phone = await browser.newPage({ baseURL: app, viewport: { width: 390, height: 600 }, deviceScaleFactor: 2, timezoneId: 'Asia/Tashkent' })
for (const p of [wide, phone]) {
  await p.context().addCookies(await page.context().cookies())
  await prefs(p, 'glass', 'closed')
}
// on a phone, where the picture starts when it isn't the top of the page: the dashboard from the month's
// figures down (today's sales may still be nothing at the hour this runs), the debts from the list
const LANDING = [
  ['dashboard', '/', ['main a.glass', 1]],
  ['debts', '/debts', ['main input', 0]],
  ['order', `/orders/${orders.items[0].id}`],
  ['profit', '/profit'],
]
for (const [name, path, from] of LANDING) {
  await open(wide, path)
  await wide.screenshot({ path: `${site}/shots/${name}.jpg`, type: 'jpeg', quality: 80, scale: 'css' })
  await open(phone, path)
  if (from) {
    // without the see-through top bar, which would show what is scrolled away through it
    await phone.addStyleTag({ content: '.shell-top { visibility: hidden }' })
    await phone.evaluate(([selector, i]) => {
      const el = document.querySelectorAll(selector)[i]
      scrollTo(0, el.getBoundingClientRect().top + scrollY - 20)
    }, from)
    await phone.waitForTimeout(300)
  }
  await phone.screenshot({ path: `${site}/shots/${name}-phone.jpg`, type: 'jpeg', quality: 80 })
  console.log(`shots/${name}.jpg, shots/${name}-phone.jpg`)
}

// the link preview (og:image in index.html): the landing page's first screen, logged out, without the
// switches. The app was built before the pictures above were taken, so they are served from the folder.
// JPEG: WhatsApp drops preview pictures over about 300 KB.
const preview = await browser.newPage({ baseURL: app, viewport: { width: 1200, height: 630 }, timezoneId: 'Asia/Tashkent' })
await preview.route('**/shots/*', r => r.fulfill({ path: `${site}${new URL(r.request().url()).pathname}` }))
await prefs(preview)
await open(preview, '/')
// the hero's big logo would push the text off the picture; the header's small one names us
await preview.addStyleTag({ content: '.lp header > :last-child { visibility: hidden } .lp-logo { display: none }' })
await preview.screenshot({ path: `${site}/og.jpg`, type: 'jpeg', quality: 85 })
console.log('og.jpg')
await browser.close()
