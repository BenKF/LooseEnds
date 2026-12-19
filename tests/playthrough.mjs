import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const executablePath = process.env.BROWSER_PATH || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(path => existsSync(path))
const base = process.env.GAME_URL || 'http://127.0.0.1:5173/'
const shots = new URL('../.qa/', import.meta.url)
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--enable-webgl', '--use-angle=swiftshader'],
})

const errors = []
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
const page = await context.newPage()
let activePage = page
page.setDefaultTimeout(6500)

function observe(p) {
  p.on('pageerror', error => errors.push(String(error)))
  p.on('console', message => {
    if (message.type() !== 'error') return
    const source = message.location().url
    if (!source.includes('favicon') && !message.text().includes('favicon')) errors.push(`${source}: ${message.text()}`)
  })
  p.on('response', response => {
    if (response.status() >= 400 && !response.url().includes('favicon')) errors.push(response.url())
  })
}
observe(page)

const button = (name, p = page) => p.getByRole('button', { name, exact: true })
const click = name => button(name).click()
const esc = () => page.keyboard.press('Escape')
const ready = (p = page) => p.locator('.room-view:not(.resting) canvas').waitFor()
const storage = (p = page) => p.evaluate(() => JSON.parse(localStorage.getItem('loose-ends:case:v1')))

async function snap(name, p = page) {
  if (!process.env.SHOTS) return
  mkdirSync(shots, { recursive: true })
  await p.evaluate(() => document.fonts.ready.then(() => undefined))
  await p.waitForTimeout(250)
  await p.screenshot({ path: fileURLToPath(new URL(`${name}.png`, shots)) })
}

async function spot(name, turn) {
  const mark = page.locator(`.room-view:not(.resting) .marker[data-spot="${name}"]:not([hidden])`)
  if (turn && !(await mark.count())) {
    await page.keyboard.down(turn)
    try {
      await mark.waitFor({ state: 'attached' })
    } finally {
      await page.keyboard.up(turn)
    }
  } else {
    await mark.waitFor({ state: 'attached' })
  }
  const { x, y } = await mark.evaluate(el => el.getBoundingClientRect().toJSON())
  await page.mouse.move(x, y)
  await page.mouse.click(x, y)
}

async function map(room) {
  await click('Map')
  await click(`Travel to ${room}`)
  await ready()
  await page.waitForTimeout(80)
}

async function startDesktop() {
  await page.goto(base)
  await button('New Investigation').waitFor()
  await snap('title')
  await click('How to Play')
  await click('Got it')
  await click('Settings')
  await page.getByLabel('Sound & rain ambience').uncheck()
  await click('Done')
  await click('New Investigation')
  await page.locator('.room-view canvas').waitFor()
  await snap('brief')
  await click('Begin search')
  await ready()
  await page.waitForTimeout(120)
  await snap('apartment')
}

async function collectApartment() {
  await spot('autopsy')
  await click('Pin to board')
  await click('Done')
  await snap('evidence-scene')
  await click('Camera')
  await spot('watch')
  await click('Done')
  await click('UV light')
  await spot('ticket')
  await click('File ticket')
  const text = await page.locator('.veil:not([hidden]) .typescript').innerText()
  const box = text.match(/Box (\d{3})/)?.[1]
  assert.ok(box, 'UV evidence revealed a three-digit locker number')
  await click('Pin to board')
  await click('Done')

  await click('Board')
  await click('Connect')
  const cards = page.locator('.pin-face')
  await cards.nth(0).click()
  await cards.nth(1).click()
  await click('Label string')
  await page.getByLabel('Board text').fill('Near doorway')
  await click('Save')
  await click('Note')
  await page.getByLabel('Board text').fill('Who rented the locker?')
  await click('Save')
  await snap('board')
  assert.ok(await page.locator('.board-view').evaluate(view => {
    const rect = view.getBoundingClientRect()
    const cards = [...view.querySelectorAll('.pin-card')]
    return cards.length === 3 && cards.every(card => {
      const b = card.getBoundingClientRect()
      return b.x >= rect.x && b.y >= rect.y && b.right <= rect.right && b.bottom <= rect.bottom
    })
  }), 'All three pins remain fully visible after adding the note')
  await esc()

  await page.reload()
  await click('Continue')
  await ready()
  const game = await storage()
  assert.equal(game.links[0]?.label, 'Near doorway')
  assert.equal(game.pins.length, 3)
  assert.ok(game.found.includes('watch') && game.photos.some(p => p.id === 'watch'))
  return box
}

async function followTrail() {
  await click('Map')
  await snap('map')
  await click('Travel to Ground floor')
  await ready()
  await snap('lobby')
  await spot('cctv')
  await click('21:28')
  await snap('cctv')
  await click('Capture still')
  await click('Done')
  await esc()

  await map('Jazz bar')
  await snap('bar')
  await spot('tags', 'ArrowRight')
  await click('Done')

  await map('Accounts office')
  await snap('office')
  await spot('work')
  await page.locator('.crt .row').filter({ hasText: '[DRAFT]' }).click()
  const ref = (await page.locator('.crt article').innerText()).match(/C\d{4}/)?.[0]
  assert.ok(ref, 'The draft cites a four-digit civil reference')
  await snap('terminal')
  await esc()
  await spot('martin')
  await click('Where were you after nine?')
  await page.getByLabel('Choose evidence to present').selectOption('entry')
  await click('Show')
  await snap('interview')
  assert.ok((await storage()).found.includes('challenge-martin'))
  await esc()
  return ref
}

async function processEvidence(box, ref) {
  await map('Left luggage')
  await snap('depot')
  await spot('lockers')
  await page.getByLabel('Box number').fill('000')
  await click('Open box')
  await page.getByText(/Nothing tied/).waitFor()
  await page.getByLabel('Box number').fill(box)
  await click('Open box')
  await click('Wrapped parcel')
  await click('Done')
  await click('Dust weapon')
  await click('Use print kit')
  const rect = await page.locator('.specimen').boundingBox()
  assert.ok(rect)
  await page.mouse.move(rect.x + 12, rect.y + 50)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width - 12, rect.y + 50, { steps: 8 })
  await page.mouse.up()
  await click('Lift print')
  await click('Done')
  await esc()

  await map('Records & lab')
  await snap('hq')
  await spot('lab')
  await page.getByLabel('Reference card').selectOption('1')
  await click('Compare prints')
  await page.getByText(/Ridge mismatch/).waitFor()
  await page.getByLabel('Reference card').selectOption('0')
  await snap('lab')
  await click('Compare prints')
  await click('Done')
  await esc()
  await spot('records')
  await page.getByLabel('Search C-number or surname').fill(ref)
  await page.locator('.crt .row').click()
  await esc()
  await click('Casebook')
  await click('Timeline')
  await snap('timeline')
  await esc()
}

async function fileReport() {
  await click('Report')
  const report = {
    Suspect: 'nell',
    Weapon: 'Brass bookend',
    Motive: 'Conceal embezzlement',
    'Time of death': '21:30 – 22:00',
    'Evidence: Means': 'weapon',
    'Evidence: Motive': 'draft',
    'Evidence: Opportunity': 'match',
  }
  for (const [field, value] of Object.entries(report)) {
    await page.getByRole('combobox', { name: field, exact: true }).selectOption(value)
  }
  await snap('report')
  await click('File report')
  await click('Stamp & submit')
  await page.getByText('Wrong suspect', { exact: true }).waitFor()
  await click('Revise')
  await page.getByRole('combobox', { name: 'Suspect', exact: true }).selectOption('martin')
  await click('File report')
  await click('Stamp & submit')
  await page.getByText('Case closed', { exact: true }).waitFor()
  await page.getByText('Findings: 7 / 7').waitFor()
  await snap('solved')

  await click('Main menu')
  await click('New Investigation')
  await page.getByLabel('Case number').fill('73')
  await click('Replace & start')
  await click('Begin search')
  await ready()
  assert.equal((await storage()).seed, 73)
}

async function playMobile() {
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const mobile = await mobileContext.newPage()
  activePage = mobile
  observe(mobile)
  mobile.setDefaultTimeout(6000)
  const tap = name => button(name, mobile).tap()
  await mobile.goto(new URL('?case=73', base).href)
  await button('New Investigation', mobile).waitFor()
  await snap('phone-title', mobile)
  await tap('New Investigation')
  await tap('Begin search')
  await ready(mobile)
  await snap('phone-scene', mobile)
  await tap('Room index')
  await tap('Chalk outline')
  await tap('Done')
  await tap('Close')
  await tap('Room index')
  await tap('Broken watch')
  await tap('Photograph dial')
  await mobile.locator('.veil:not([hidden]) .snapshot').waitFor()
  await tap('Done')
  await tap('Close')
  await tap('Map')
  await snap('phone-map', mobile)
  await tap('Travel to Jazz bar')
  await ready(mobile)
  await tap('Report')
  await snap('phone-report', mobile)
  assert.equal((await storage(mobile)).seed, 73)
}

try {
  await startDesktop()
  const box = await collectApartment()
  const ref = await followTrail()
  await processEvidence(box, ref)
  await fileReport()
  await playMobile()
  assert.deepEqual(errors, [])
  console.log('Playthrough OK')
} catch (error) {
  if (errors.length) console.error('Browser errors:', errors)
  try {
    await snap('failure', activePage)
  } catch (captureError) {
    console.error('Failure screenshot unavailable:', captureError)
  }
  throw error
} finally {
  await browser.close()
}
