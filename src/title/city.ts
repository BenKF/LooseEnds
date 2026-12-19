import { detective } from './detective.ts'

const height = 360
const round = Math.round

export function pixel(g: CanvasRenderingContext2D) {
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  const line = (x: number, y: number, u: number, v: number, color: string, thickness = 1) => {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x - u), Math.abs(y - v))))
    for (let i = 0; i <= steps; i++) {
      box(x + (u - x) * i / steps, y + (v - y) * i / steps, thickness, thickness, color)
    }
  }
  const glow = (x: number, y: number, radius: number, color: string) => {
    const gradient = g.createRadialGradient(x, y, 0, x, y, radius)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, 'transparent')
    g.fillStyle = gradient
    g.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  }
  const poly = (color: string, ...points: number[]) => {
    const ys = points.filter((_, i) => i % 2)
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const cuts: number[] = []
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const a = points[j + 1]
        const b = points[i + 1]
        if ((a > y) !== (b > y)) cuts.push(round(points[j] + (y - a) * (points[i] - points[j]) / (b - a)))
      }
      cuts.sort((a, b) => a - b)
      for (let i = 0; i < cuts.length; i += 2) box(cuts[i], y, cuts[i + 1] - cuts[i], 1, color)
    }
  }
  return { g, box, line, poly, glow }
}

export type Brush = ReturnType<typeof pixel>

function cityRandom() {
  let state = 3045
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0
    return (state >>> 0) / 4294967296
  }
  const n = (k: number) => Math.floor(random() * k)
  const choose = (colors: readonly string[]) => colors[n(colors.length)]
  return { random, n, choose }
}

type CityRandom = ReturnType<typeof cityRandom>

const windowColors = ['#9de2e7', '#67a0b4', '#f5af67', '#8cdbf4', '#f6cd92', '#f98e56']
const buildingColors = ['#346480', '#244963', '#172f47', '#102039', '#0a1628']
const buildingShadows = ['#305774', '#203e58', '#12283e', '#0c192d', '#081221']

function paintSky({ g, box, glow }: Brush, { n, choose }: CityRandom, w: number, moon: number) {
  const sky = g.createLinearGradient(0, 0, 0, 280)
  const skyColors = ['#0b1d33', '#194263', '#2d7195', '#59adc0', '#ef9979']
  skyColors.forEach((color, i) => sky.addColorStop(i / 4, color))
  g.fillStyle = sky
  g.fillRect(0, 0, w, height)

  glow(moon, 82, 152, '#73d5ff55')
  glow(moon, 71, 64, '#9fdbef69')
  glow(moon, 71, 31, '#a5feff91')
  for (let j = -17; j <= 17; j++) {
    const dx = round(Math.sqrt(304 - j * j))
    box(moon - dx, 71 + j, dx * 2, 1, '#e8f5e9')
  }
  for (let i = 0; i < 48; i++) {
    const x = n(28) - 14
    const y = n(28) - 14
    if (x * x + y * y < 210) box(moon + x, 71 + y, n(5) + 2, n(3) + 1, '#b3dee342')
  }

  const clouds = ['#0a203937', '#142f493d', '#86cee61d', '#18335354']
  for (let i = 0; i < w * 0.25; i++) {
    const x = n(w)
    const y = n(125)
    const a = n(75) + 10
    if (Math.abs(x + a / 2 - moon) < 45 && y > 39 && y < 78) continue
    const color = choose(clouds)
    for (let j = 0; j < a; j += 3) {
      const h = Math.sin(j / a * Math.PI) * (6 + Math.sin(j * 0.35) * 2) + n(2)
      box(x + j, y - h, 3, h + 1, color)
    }
    if (n(3) === 1) box(x - 2, y + 2, a * 0.8, 1, '#9acdef20')
  }
}

function building({ g, box, line, glow }: Brush, { n, random, choose }: CityRandom, x: number, y: number, w: number, layer: number) {
  const fill = buildingColors[layer]
  const shade = buildingShadows[layer]
  const gap = 3 + layer
  const half = round(w * 0.7)
  box(x, y, w, 313 - y, fill)
  box(x + half, y, w - half, 313 - y, shade)
  box(x - 1, y - 1, w + 2, 2, shade)
  box(x + 3, y - n(6), w * 0.52, 6, shade)

  if (n(2)) {
    const aerial = x + 2 + n(w - 4)
    const top = y - 6 - n(22)
    line(aerial, top, aerial, y, shade)
    line(aerial - 2, y - 6, aerial + 2, y - 6, shade)
    box(aerial, top, 1, 2, '#ff6049')
    glow(aerial, top, 5, '#ff48255c')
  }

  for (let j = y + 4; j < 298; j += gap + 1) {
    if (layer >= 2) box(x, j - 1, w, 1, '#080f2038')
    for (let i = x + 2; i < x + w - 2; i += gap) {
      const active = n(10) < 4
      const color = active ? choose(windowColors) : '#07122270'
      g.globalAlpha = active ? (layer === 0 ? 0.22 : 0.42 + random() * 0.57) : 0.37
      box(i, j, gap - 2, gap - 1, color)
      if (layer >= 2 && n(2)) box(i, j + 2, gap - 2, 1, '#08101d90')
      if (active && layer >= 2 && n(24) === 0) glow(i + 1, j + 1, 7, color + '77')
      g.globalAlpha = 1
    }
  }
}

function spire({ box, line, glow }: Brush, { n, choose }: CityRandom, x: number, y: number) {
  const stone = '#15314a'
  for (const s of [-1, 1]) {
    box(x + s * 6 - 1, y + 11, 2, 27, stone)
    line(x + s * 6, y + 12, x + s * 6, y + 21, '#8cbac9')
  }
  box(x - 1, y - 14, 3, 29, stone)
  box(x, y - 25, 1, 28, stone)
  box(x - 3, y, 7, 29, stone)
  box(x - 6, y + 14, 13, 25, stone)
  box(x - 11, y + 24, 23, 95, stone)
  box(x - 14, y + 38, 29, 104, stone)
  box(x + 5, y + 19, 6, 102, '#0e233a')
  box(x + 9, y + 38, 6, 109, '#0a223a')
  for (let j = -9; j <= 9; j += 3) {
    const top = y + 11 + Math.abs(j) * 2
    box(x + j, top, 1, 98, '#47708b')
    for (let i = 0; i < 22; i++) {
      if (n(10) > 3) box(x + j, top + i * 5, 1, 3, i < 3 ? '#fad091' : choose(windowColors))
    }
  }
  for (let i = 0; i < 3; i++) box(x - 4, y + 3 + i * 3, 9, 1, '#fec085')
  box(x - 1, y - 25, 3, 2, '#f36b4f')
  glow(x, y - 25, 8, '#ff482e84')
}

function tower({ box, line, poly }: Brush, x: number, y: number) {
  const navy = '#091929'
  for (const s of [-1, 1]) {
    line(x + s * 10, y + 17, x + s * 14, y + 60, navy, 2)
    line(x + s * 10, y + 27, x - s * 13, y + 52, navy)
  }
  box(x - 14, y, 29, 27, navy)
  poly(navy, x - 17, y + 1, x, y - 9, x + 18, y + 1)
  box(x - 13, y + 2, 3, 23, '#163248')
  for (let i = 0; i < 3; i++) box(x - 15, y + 2 + i * 10, 31, 2, '#07121e')
  box(x - 17, y + 28, 36, 2, navy)
  line(x + 17, y - 2, x + 17, y + 46, navy)
  for (let j = 2; j < 42; j += 4) box(x + 14, y + j, 4, 1, navy)
}

function cable({ box }: Brush, x1: number, y1: number, x2: number, y2: number, sag: number, color: string) {
  for (let x = x1; x < x2; x++) {
    const f = (x - x1) / (x2 - x1)
    box(x, y1 + (y2 - y1) * f + 4 * sag * f * (1 - f), 1, 1, color)
  }
}

function hotelFacade({ box, line }: Brush, { n, choose }: CityRandom, w: number, edge: number) {
  box(edge, 0, w - edge, 312, '#130f20')
  box(edge + 1, 0, 3, 312, '#433043')
  const bricks = ['#231829', '#271928', '#1d1928', '#171727']
  for (let j = 0; j < 300; j += 4) {
    for (let x = edge + 3; x < w; x += 10) box(x + (j % 8 ? 0 : 4), j, 9, 3, choose(bricks))
  }

  const panes = ['#e68144', '#ba4933', '#60283a', '#233244']
  const metal = '#070c17'
  for (let j = -12; j < 290; j += 59) {
    for (let x = edge + 13; x < w; x += 32) {
      box(x - 3, j - 3, 26, 40, '#070f1b')
      box(x, j, 20, 33, n(3) ? '#964430' : '#183547')
      for (let i = 0; i < 4; i++) {
        box(x + 1 + i % 2 * 10, j + 1 + Math.floor(i / 2) * 17, 8, 14, n(3) ? choose(panes) : '#ffc66d')
      }
      box(x - 4, j + 34, 27, 3, '#0c101d')
      for (let k = 0; k < 5; k++) box(x, j + k * 3, 20, 1, '#100e1da3')
    }
    box(edge - 6, j + 38, w - edge + 8, 4, metal)
    box(edge - 6, j + 23, w - edge + 8, 2, metal)
    for (let x = edge - 6; x < w; x += 5) box(x, j + 23, 1, 17, metal)
    line(edge + 2, j + 41, edge + 43, j + 97, metal, 3)
    line(edge + 17, j + 41, edge + 58, j + 97, metal, 3)
    for (let k = 0; k < 11; k++) box(edge + 6 + k * 4, j + 44 + k * 5, 17, 2, metal)
  }
}

function hotelSign({ box, glow }: Brush, x: number) {
  for (const y of [55, 159]) {
    box(x, y, 31, 4, '#070f18')
    box(x + 1, y + 1, 29, 1, '#ae4539')
  }
  glow(x + 10, 106, 98, '#ff463648')
  glow(x + 4, 126, 57, '#f02c1847')
  box(x - 12, 37, 27, 136, '#0e1120')
  box(x - 11, 38, 23, 133, '#8b3034')
  box(x - 10, 39, 21, 131, '#290f1f')
  for (const s of [-1, 1]) box(x + s * 9, 41, 1, 127, '#ff6848')

  const glyphs = ['101101111101101', '111101101101111', '111010010010010', '111100110100111', '100100100100111']
  glyphs.forEach((bits, i) => {
    const y = 46 + i * 24
    glow(x, y + 9, 21, '#ff3d2d94')
    for (let a = 0; a < bits.length; a++) {
      if (bits[a] !== '1') continue
      const u = x - 6 + (a % 3) * 4
      const v = y + Math.floor(a / 3) * 4
      box(u, v, 4, 4, '#fa3d2b')
      box(u + 1, v + 1, 3, 3, '#ffa376')
    }
  })
}

function leftFacade(pen: Brush, rng: CityRandom, left: number) {
  const { box, line } = pen
  building(pen, rng, -3, 7, left + 4, 4)
  box(0, 0, left, 307, '#070d1ce8')
  box(left, 0, 3, 308, '#101c2d')
  for (let j = 8; j < 272; j += 58) {
    box(0, j, left + 12, 5, '#050d18')
    box(0, j - 21, left + 12, 2, '#050d18')
    for (let x = 0; x < left + 13; x += 7) box(x, j - 20, 1, 20, '#050d18')
    line(left - 45, j + 3, left + 7, j + 55, '#050d18', 4)
  }
}

function rooftop({ box, line }: Brush, { n, choose }: CityRandom, w: number, hero: number, neon: number) {
  const puddles = ['#163046', '#112a3d', '#0a1425', '#050e1a', '#132538']
  const blueReflections = ['#3d788d', '#1c4864', '#265672', '#4796aa']
  const redReflections = ['#b23f30', '#632234', '#381c2b', '#f66739']
  box(0, 288, w, 72, '#070f1e')
  for (let y = 293; y < height; y++) {
    const dx = round((y - 293) * 0.3)
    box(0, y, w, 1, y < 324 ? '#0b1c2a' : '#0a1422')
    for (let i = 0; i < w * 0.041; i++) {
      const x = n(w)
      const a = n(13 + dx)
      box(x, y, a, 1, choose(puddles))
      if (Math.abs(x - hero + 60) < n(60) + 10) box(x, y, a, 1, choose(blueReflections))
      if (Math.abs(x - neon) < n(42) + 4) box(x, y, a, 1, choose(redReflections))
    }
  }
  for (let i = 0; i < 9; i++) line(i * w / 8, 298, i * w / 8 + (i - 5) * 21, 359, '#040c16')
  for (const y of [306, 325, 352]) box(0, y, w, 1, '#061121')
  box(0, 284, w, 10, '#08111f')
  box(0, 284, w, 1, '#355769')
  box(0, 289, w, 1, '#172d3f')
  for (let x = round(hero % 39); x < w; x += 39) {
    box(x, 242, 4, 47, '#07101c')
    box(x, 242, 1, 43, x > hero ? '#933f31' : '#37627b')
    box(x - 2, 281, 8, 5, '#07101c')
  }
  for (const y of [242, 263]) {
    box(0, y, w, 4, '#050e17')
    box(0, y, w, 1, '#467088')
    box(hero, y, w - hero, 1, '#9d5038')
    for (let i = 0; i < w / 6; i++) box(n(w), y, n(4), 1, '#102031')
  }
  for (let i = 0; i < 28; i++) box(hero - 32 - n(25), 324 + n(20), 54 + n(42), 1 + n(3), '#060e19')
}

function paint(g: CanvasRenderingContext2D, w: number) {
  const pen = pixel(g)
  const { box, glow } = pen
  const rng = cityRandom()
  const { n } = rng
  const hero = round(w * 0.686)
  const moon = round(w * 0.655)

  paintSky(pen, rng, w, moon)
  for (let layer = 0; layer < 3; layer++) {
    for (let x = -4; x < w;) {
      const a = 10 + n(19) + 5 * layer
      const y = 104 + layer * 29 + n(71) - Math.min(48, Math.abs(x - hero) * 0.18)
      building(pen, rng, x, y, a, layer)
      x += a - 2
    }
  }

  spire(pen, rng, round(w * 0.539), 74)
  glow(hero, 183, 140, '#6fcde480')
  glow(w * 0.571, 213, 93, '#84def281')
  for (let x = 0; x < w;) {
    const a = 19 + n(27)
    const y = 173 + n(48) - Math.min(71, Math.abs(x - hero) * 0.23)
    building(pen, rng, x, y, a, 3)
    x += a - 3
  }
  for (let x = 0; x < w;) {
    const a = 23 + n(24)
    const y = 218 + n(46) - Math.min(65, Math.abs(x - hero) * 0.3)
    building(pen, rng, x, y, a, 4)
    x += a - 1
  }

  const wx = round(w * 0.464)
  building(pen, rng, wx - 27, 178, 55, 3)
  tower(pen, wx, 130)
  const rx = round(w * 0.8)
  building(pen, rng, rx - 16, 144, 37, 3)
  tower(pen, rx, 101)
  for (const y of [22, 26, 37]) cable(pen, round(w * 0.235), -6, wx, 142, y, '#081324')
  cable(pen, rx, 124, w, 45, 17, '#091528')
  cable(pen, rx, 128, w, 51, 19, '#091528')
  cable(pen, rx - 8, 125, w, 89, 10, '#0f1c30')

  const edge = round(w * 0.898)
  const neon = edge - 22
  hotelFacade(pen, rng, w, edge)
  hotelSign(pen, neon)
  leftFacade(pen, rng, round(w * 0.27))
  glow(hero - 42, 218, 100, '#418fab59')
  glow(hero + 48, 237, 72, '#ef644442')
  rooftop(pen, rng, w, hero, neon)
  detective(pen, hero, 107)

  for (let i = 0; i < w * 61; i++) box(n(w), n(height), 1, 1, n(2) ? '#b3e6fe0c' : '#05091416')
}

function paintRain({ box }: Brush, width: number, time: number) {
  for (let i = 0; i < width * 1.06; i++) {
    const speed = i % 8 + 1
    const x0 = (i * 131.771) % width
    const y = (i * 57.843 + time * (0.052 + speed * 0.014)) % 384 - 11
    const x = (width + x0 - y * 0.21) % width
    const color = i % 9 === 0 ? '#acdff279' : i % 4 === 0 ? '#99cee958' : '#82c2e530'
    for (let j = 0; j < 2 + speed; j++) box(x - j * 0.21, y + j, 1, 1, color)
  }
  for (let i = 0; i < width / 6; i++) {
    const t = (time * 0.007 + i * 8.933) % 7
    if (t >= 2) continue
    const x = (i * 221.21) % width
    const y = 294 + (i * 23.462) % 64
    box(x, y, 2 + t * 3, 1, '#d2deee80')
    box(x - 1, y - 1, 1, 1, '#aadaff50')
  }
}

export function skyline(canvas: HTMLCanvasElement, motion: boolean) {
  const g = canvas.getContext('2d')
  const base = document.createElement('canvas')
  const background = base.getContext('2d')
  if (!g || !background) return

  const pen = pixel(g)
  let width = 0
  let frame = 0
  let last = 0

  function render(time: number) {
    pen.g.drawImage(base, 0, 0)
    paintRain(pen, width, time)
  }

  function tick(t: number) {
    if (t - last >= 42) {
      render(t)
      last = t
    }
    frame = requestAnimationFrame(tick)
  }

  const resize = () => {
    const w = Math.max(490, round(height * canvas.clientWidth / Math.max(1, canvas.clientHeight)))
    if (w === width) return
    width = w
    canvas.width = base.width = w
    canvas.height = base.height = height
    paint(background, width)
    render(0)
  }

  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  if (motion) frame = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
  }
}
