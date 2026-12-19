import * as T from 'three'
import type { Place } from '../case.ts'
import type { Paint } from './kit.ts'
import { Props } from './props.ts'

const wallColors: Record<Place, string> = {
  flat: '#556466',
  lobby: '#c6a474',
  office: '#67817c',
  bar: '#5f3344',
  depot: '#638484',
  pd: '#60798e',
}

function floor(p: Props, tiles: boolean) {
  const { b, rand } = p
  if (tiles) {
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 14; j++) {
        b(-4.31 + 0.575 * i, -0.027, -3.71 + 0.572 * j, 0.567, 0.05, 0.565, (i + j) % 2 ? '#6c7777' : '#b6aa92')
      }
    }
    return
  }

  const stain = ['#854934', '#945438', '#94563c', '#884936', '#773f32']
  for (let i = 0; i < 32; i++) {
    for (let j = -1; j < 5; j++) {
      const x = -4.6 + j * 2.3 + 1.15 + (i % 3) * 0.74
      b(x, -0.027, -3.875 + i * 0.25, 2.295, 0.048, 0.247, stain[Math.floor(rand() * stain.length)])
    }
  }
}

function wallArt(p: Props) {
  const { b, rand, art } = p
  const hills = ['#935348', '#553947', '#203441']
  for (const s of [-1, 1]) {
    b(s * 4.46, 2.19, 0.13, 0.08, 1.52, 2.34, '#41252b')
    art(s * 4.403, 2.19, 0.13, 2.18, 1.36, (g, w, h) => {
      g.fillStyle = '#bc7751'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#ffc481'
      g.beginPath()
      g.arc(w * 0.61, h * 0.31, h * 0.19, 0, 7)
      g.fill()
      for (let layer = 0; layer < hills.length; layer++) {
        for (let i = 0; i < w; i += 3) {
          g.fillStyle = hills[layer]
          const y = h * (0.36 + layer * 0.18 + 0.16 * Math.sin(i * 0.057 + layer * 4))
          g.fillRect(i, y + Math.floor(rand() * 7), 3, h)
        }
      }
    }, s === 1 ? 'right' : 'left', false, 44)
  }

  b(0, 2, 3.88, 2.57, 1.53, 0.1, '#432d29')
  b(0, 2, 3.8, 2.45, 1.42, 0.065, '#976640')
  for (let i = 0; i < 14; i++) {
    const x = rand() * 2 - 1
    const y = 1.52 + rand() * 0.91
    const z = 3.74 - i * 0.006
    b(x, y, z, 0.2 + rand() * 0.13, 0.32, 0.01, i % 3 ? '#dfc396' : '#bec4ab')
    b(x, y + 0.12, z - 0.012, 0.032, 0.034, 0.02, '#b32d25')
  }
}

function exit(p: Props, id: Place) {
  const { b, sign, spot } = p
  const x = 3.52
  b(x, 1.265, -3.802, 1.48, 2.53, 0.148, '#46282d')
  b(x, 1.21, -3.704, 1.25, 2.42, 0.093, '#854837')
  for (const y of [0.66, 1.72]) b(x, y, -3.647, 0.94, 0.87, 0.041, '#683632')
  b(x - 0.485, 1.04, -3.57, 0.098, 0.14, 0.144, '#edb653')
  sign(x, 2.76, -3.76, 0.96, 0.28, id === 'flat' ? '3B' : 'EXIT', '#232331', '#ffe4b1')
  spot('door', x, 1.56, -3.62, 1.22, 2.42, 0.31, 2.22)
  if (id === 'flat') {
    for (const y of [0.9, 1.4]) {
      sign(x, y, -3.535, 1.53, 0.114, '// POLICE LINE //', '#ffbe31', '#161720')
    }
  }
}

function shell(p: Props, id: Place) {
  const { b } = p
  const tiles = ['depot', 'lobby', 'pd'].includes(id)
  const timber = id === 'bar' ? '#451f29' : '#623936'
  const wall = wallColors[id]

  p.scene.background = new T.Color('#122338')
  p.scene.fog = new T.FogExp2('#122338', 0.032)
  p.scene.add(new T.HemisphereLight(id === 'bar' ? '#ffe1ed' : '#fee7d6', '#a78787', id === 'bar' ? 1.06 : 1.32))
  p.light(0, 3.05, 0.6, tiles || id === 'office' ? '#e1f5ff' : '#ffcd8b', id === 'bar' ? 3.2 : 6.5, 7.3)

  b(0, 1.8, -4.06, 9.36, 3.6, 0.12, wall)
  b(0, 1.8, 4.06, 9.36, 3.6, 0.12, wall)
  b(0, 3.64, 0, 9.4, 0.1, 8.2, '#79675b')
  b(0, -0.09, 0, 9.32, 0.14, 8.11, '#35262c')
  for (const s of [-1, 1]) {
    b(s * 4.66, 1.8, 0, 0.12, 3.6, 8.1, wall)
    b(s * 4.56, 0.51, 0, 0.105, 1.02, 8, timber)
    b(0, 0.51, s * 3.947, 9.18, 1.02, 0.09, timber)
    for (const y of [0.09, 1.04, 3.46]) {
      b(s * 4.5, y, 0, 0.19, 0.115, 8, timber)
      b(0, y, s * 3.9, 9.18, 0.12, 0.18, timber)
    }
    for (let i = -4; i <= 4; i++) {
      b(i, 0.51, s * 3.879, 0.058, 0.89, 0.057, '#8a523b')
      b(s * 4.475, 0.51, i, 0.06, 0.89, 0.07, '#8a523b')
    }
  }
  floor(p, tiles)
  wallArt(p)
  exit(p, id)

  if (tiles || id === 'office') {
    for (const x of [-2, 1.7]) {
      b(x, 3.49, 0, 1.8, 0.15, 0.51, '#483941')
      b(x, 3.4, 0, 1.66, 0.052, 0.44, '#fff4cd', true)
    }
  }
}

const chalkRug: Paint = (g, w, h) => {
  g.fillStyle = '#732e32'
  g.fillRect(0, 0, w, h)
  for (const off of [4, 9, 24, 29]) {
    g.strokeStyle = off % 2 ? '#d19256' : '#392e38'
    g.lineWidth = 3
    g.strokeRect(off, off, w - 2 * off, h - 2 * off)
  }
  g.fillStyle = '#cd8655'
  for (let i = 17; i < w - 14; i += 15) {
    for (const y of [17, h - 17]) g.fillRect(i - 3, y - 3, 6, 6)
  }
  g.fillStyle = '#d8965b'
  for (let j = 16; j < h - 12; j += 15) {
    for (const x of [17, w - 17]) g.fillRect(x - 3, j - 3, 6, 6)
  }
  g.fillStyle = '#893d39'
  for (let i = 38; i < w - 30; i += 17) {
    for (let j = 38; j < h - 30; j += 17) g.fillRect(i, j, 5, 5)
  }

  g.save()
  g.translate(w * 0.5, h * 0.5)
  g.rotate(-0.38)
  g.scale(w / 340, h / 268)
  g.lineWidth = 4
  g.lineJoin = 'round'
  g.strokeStyle = '#f8eace'
  g.beginPath()
  const path = [
    [-73, -13], [-62, -14], [-60, -23], [-43, -29], [-68, -66], [-63, -78], [-54, -79],
    [-31, -51], [-20, -27], [14, -22], [48, -32], [78, -67], [90, -67], [92, -55],
    [62, -15], [23, 0], [61, 14], [95, 34], [112, 33], [115, 45], [94, 51], [49, 35],
    [9, 25], [-29, 25], [-44, 55], [-27, 83], [-31, 94], [-41, 91], [-63, 57],
    [-56, 24], [-63, 15], [-73, 13],
  ]
  for (const [x, y] of path) g.lineTo(x, y)
  g.arc(-86, 0, 18, 0.78, Math.PI * 2 - 0.78)
  g.closePath()
  g.stroke()
  g.restore()
}

function apartmentEvidence(p: Props) {
  const { b, spot } = p
  p.art(0.39, 0.017, -0.12, 3.89, 3.05, chalkRug, 'floor', true, 90)
  spot('autopsy', 0.29, 0.091, -0.056, 1.52, 0.2, 0.95)

  b(0.32, 0.06, 0.96, 0.07, 0.07, 0.278, '#513831', false, 0.24)
  b(0.32, 0.101, 0.96, 0.137, 0.061, 0.129, '#ffd45f')
  b(0.32, 0.139, 0.96, 0.09, 0.02, 0.09, '#eee8ce')
  spot('watch', 0.32, 0.16, 0.96, 0.45, 0.34, 0.46)

  for (const [x, z, n] of [[-1.02, 0.37, 1], [0.61, 0.98, 2], [2.89, -2.38, 3]]) {
    b(x, 0.128, z, 0.18, 0.251, 0.14, '#ffbf27')
    p.sign(x, 0.147, z + 0.076, 0.162, 0.206, String(n), '#ffbf27', '#14191d')
  }
  b(3.27, 0.022, -2.39, 0.29, 0.025, 0.44, '#c1b79c', false, -0.31)
  spot('ticket', 3.27, 0.1, -2.39, 0.66, 0.28, 0.77)
}

function apartment(p: Props) {
  const { b, spot } = p
  p.window(0.32, 3.84)
  p.shelf(-2.91, -3.52, 2.16)
  p.sofa(-3.81, -0.25)
  p.lamp(-3.97, 0, 1.68, true)
  p.plant(2.29, -3.32)
  p.table(0.12, -2.97, 3.23, 1.04)
  p.computer(0.37, 0.82, -3.05, 'home')
  p.lamp(-1.06, 0.82, -2.95)

  b(1.26, 0.48, -2.93, 0.69, 0.58, 0.83, '#643531')
  for (const y of [0.32, 0.56]) {
    b(1.26, y, -2.48, 0.65, 0.195, 0.1, '#ae623e')
    b(1.26, y, -2.41, 0.186, 0.049, 0.067, '#f0b669')
  }
  spot('letter', 1.26, 0.51, -2.395, 0.77, 0.62, 0.41)
  for (let i = 0; i < 4; i++) {
    b(1.32, 0.852 + i * 0.05, -3, 0.48, 0.048, 0.36, i % 2 ? '#7b3430' : '#d6ab7f', false, i * 0.07)
  }

  p.table(-2.95, -2.05, 1.18, 0.85)
  p.phone(-2.95, 0.82, -2.05)

  p.table(-2.18, 0.04, 1.05, 1.91, 0.55)
  b(-2.27, 0.59, 0.49, 0.46, 0.061, 0.48, '#d9b583', false, 0.12)
  for (const j of [-1, 1]) {
    const x = -2.09 + 0.155 * j
    const z = -0.18 + j * 0.15
    b(x, 0.57, z, 0.148, 0.025, 0.148, '#bfd8d7')
    b(x, 0.64, z, 0.034, 0.127, 0.034, '#dbdfd3')
    b(x, 0.735, z, 0.133, 0.106, 0.133, '#8d2831')
    b(x, 0.806, z, 0.14, 0.041, 0.14, '#e0dfd0')
  }
  b(-2.38, 0.74, -0.62, 0.14, 0.38, 0.14, '#193834')
  b(-2.38, 1, -0.62, 0.06, 0.165, 0.06, '#2d4942')
  b(-2.38, 0.75, -0.62, 0.15, 0.155, 0.15, '#deb269')
  spot('glass', -2.09, 0.77, -0.18, 0.64, 0.51, 0.67)
  apartmentEvidence(p)

  p.table(3.9, 0.15, 0.98, 1.89, 0.9)
  p.lamp(3.85, 0.9, -0.34)
  p.plant(3.78, 2.74)
  p.plant(-3.16, 3.12)
}

function lobby(p: Props) {
  const { b, sign } = p
  p.window(-2.8, 2.7)
  p.sofa(-3.74, 0.29)
  p.plant(-3.95, -2.28)
  p.plant(3.76, 1.74)
  p.table(0.39, -1.06, 4.48, 0.88, 1.03)
  b(0.39, 0.49, -1.04, 4.32, 0.97, 0.78, '#814538')
  for (let i = 0; i < 10; i++) b(-1.59 + i * 0.441, 0.45, -0.62, 0.048, 0.81, 0.048, '#c18751')
  sign(0.39, 0.52, -0.58, 1.54, 0.3, 'RECEPTION', '#2c343e', '#efc06d')
  p.person('porter', 0.16, -1.94, '#cd9267', '#41262a', '#433749', 1)
  p.computer(-1.14, 1.03, -1.11, 'cctv')
  p.book(1.01, 1.03, -0.87, 'log')
  p.lamp(1.78, 1.03, -1.18)

  sign(0.74, 2.85, -3.825, 3.31, 0.43, 'CALDER COURT', '#392b32', '#ffda89')
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 5; j++) {
      const x = -0.75 + i * 0.37
      const y = 1.11 + j * 0.305
      b(x, y, -3.78, 0.351, 0.28, 0.28, '#674841')
      b(x, y + 0.064, -3.63, 0.215, 0.033, 0.04, '#cf9e58')
      b(x, y - 0.04, -3.62, 0.12, 0.05, 0.025, '#ffe4ad')
    }
  }
  p.lamp(-3.88, 0, 2.13, true)
}

function office(p: Props) {
  const { b, spot, sign } = p
  p.window(-0.9, 4.05)
  p.shelf(-3.71, -3.47, 1.24)
  p.shelf(1.9, -3.48, 1.24)
  p.plant(3.86, -1.98)
  p.table(-0.32, -1.93, 2.88, 1.25)
  p.computer(-0.66, 0.82, -2.07, 'work')
  p.book(0.56, 0.82, -1.7, 'ledger')
  p.lamp(-1.49, 0.82, -2.09)
  p.person('martin', -2.46, -1.05, '#af7051', '#322525', '#4b535a', 0)
  p.person('nell', 1.46, -0.94, '#ecc196', '#a43e28', '#447764', 3)
  p.table(-3.12, 0.01, 1.9, 0.93)
  const files = ['#973e31', '#ffe0a9', '#485f46']
  for (let j = 0; j < 6; j++) {
    b(-3.49, 0.864 + j * 0.077, 0.053, 0.4, 0.073, 0.49, files[j % files.length], false, 0.17 * j)
  }
  p.lamp(-3.86, 0.82, 0.02)

  for (let i = 0; i < 2; i++) {
    const x = 2.76 + i * 0.83
    const z = -0.92
    p.block(x, z, 0.8, 0.72)
    b(x, 0.791, z, 0.8, 1.58, 0.72, '#4c585c')
    for (let j = 0; j < 4; j++) {
      const y = 0.24 + j * 0.368
      b(x, y, z + 0.37, 0.745, 0.33, 0.079, '#757d74')
      b(x, y + 0.046, z + 0.428, 0.26, 0.08, 0.027, '#fae1bd')
      b(x, y - 0.061, z + 0.458, 0.28, 0.055, 0.083, '#34323a')
    }
  }
  spot('grievance', 3.12, 1, -0.46, 1.71, 1.68, 0.65)
  sign(-0.21, 3.34, -3.71, 2.43, 0.31, 'BENNETT & SHAW', '#162c36', '#ffcd73')
  p.plant(-3.77, 2.43)
}

function barShelves(p: Props) {
  const { b, rand } = p
  const bottles = ['#256355', '#8e4327', '#945328', '#296772']
  for (let j = 0; j < 3; j++) {
    const y = 1.09 + j * 0.55
    b(0.3, y, -3.56, 4.32, 0.09, 0.43, '#5a3028')
    for (let i = 0; i < 21; i++) {
      const x = -1.73 + i * 0.2
      const h = 0.21 + rand() * 0.12
      const color = bottles[Math.floor(rand() * bottles.length)]
      b(x, y + 0.052 + h / 2, -3.55, 0.126, h, 0.12, color)
      b(x, y + 0.103 + h, -3.55, 0.057, 0.113, 0.06, color)
      b(x, y + 0.19, -3.55, 0.135, 0.109, 0.127, '#dbc899')
    }
  }
}

function bar(p: Props) {
  const { b, sign, spot } = p
  p.window(-3.12, 2.11)
  p.light(-1, 2.43, -2.52, '#ff3058', 5.6)
  p.light(1, 2.54, 0.36, '#149bfa', 4.5)
  sign(0.37, 2.91, -3.66, 3.56, 0.58, 'THE BLUE HOUR', '#152439', '#65e6ff')
  barShelves(p)

  p.table(-0.12, -1.02, 4.19, 1.11, 1.05)
  b(-0.12, 0.52, -1.03, 4.02, 1, 0.97, '#653129')
  b(-0.12, 0.74, -0.53, 4.02, 0.047, 0.073, '#e3913e')
  p.person('barman', -0.57, -1.92, '#925139', '#1a1724', '#efcd97', 0)
  p.person('vera', -2.82, -0.7, '#edb485', '#39212b', '#ae3431', 2)
  p.person('leon', 2.77, -0.83, '#b57652', '#4c291c', '#2b5e75', 4)
  p.lamp(1.75, 1.05, -1.2)

  b(0.65, 1.24, -1.09, 0.74, 0.38, 0.5, '#aa8c66')
  b(0.65, 1.47, -1.26, 0.62, 0.149, 0.2, '#332c30')
  sign(0.65, 1.47, -1.148, 0.52, 0.105, '12.50', '#282f39', '#6af3aa')
  for (let i = 0; i < 6; i++) b(0.426 + i * 0.081, 1.448, -0.96, 0.063, 0.05, 0.109, '#fbdeb4')
  spot('till', 0.65, 1.36, -1, 0.91, 0.72, 0.68)

  b(-1.57, 1.073, -0.76, 0.45, 0.032, 0.247, '#f5cc90', false, 0.2)
  b(-1.58, 1.096, -0.734, 0.076, 0.02, 0.07, '#ad3232')
  spot('policy', -1.57, 1.18, -0.76, 0.62, 0.34, 0.44)
  p.table(2.18, 0.84, 1.31, 0.76, 0.94)
  p.book(1.94, 0.94, 0.84, 'tags')
  p.sofa(-3.77, 1.54)

  for (const x of [-1.47, 0.34, 1.46]) {
    p.block(x, 0.14, 0.46, 0.46)
    b(x, 0.37, 0.14, 0.11, 0.71, 0.11, '#957846')
    b(x, 0.755, 0.14, 0.49, 0.132, 0.49, '#a8323e')
    b(x, 0.044, 0.14, 0.43, 0.092, 0.43, '#4e3a3b')
  }
  for (const x of [-2, 0, 2]) {
    b(x, 3.24, 0, 0.035, 0.7, 0.035, '#231825')
    b(x, 2.77, 0, 0.46, 0.31, 0.45, '#ce5336')
    b(x, 2.60, 0, 0.4, 0.048, 0.4, '#ffba61', true)
  }
}

function depot(p: Props) {
  const { b, sign, spot } = p
  p.window(-3.19, 1.98)
  sign(0.18, 3.01, -3.6, 4.25, 0.43, 'LEFT LUGGAGE   /   24 H', '#183746', '#ffd467')
  p.block(0.21, -3.42, 4.3, 0.95)
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 4; j++) {
      const x = -1.66 + i * 0.531
      const y = 0.43 + j * 0.644
      b(x, y, -3.406, 0.523, 0.635, 0.89, '#273c4b')
      b(x, y, -2.952, 0.485, 0.603, 0.069, i % 2 ? '#357171' : '#408586')
      for (let a = 0; a < 3; a++) b(x, y + 0.16 + a * 0.038, -2.91, 0.214, 0.018, 0.02, '#193846')
      b(x - 0.14, y - 0.01, -2.891, 0.088, 0.18, 0.07, '#dab052')
      b(x + 0.06, y + 0.021, -2.902, 0.19, 0.086, 0.019, '#f0d5b5')
    }
  }
  spot('lockers', 0.22, 1.49, -2.87, 4.33, 2.64, 0.8)
  p.table(2.77, -0.36, 2.25, 1.11, 1.06)
  b(2.77, 0.52, -0.36, 2.12, 1, 1, '#77513d')
  p.book(2.24, 1.06, -0.21, 'rentals')
  p.lamp(3.53, 1.06, -0.68)

  p.block(-2.95, -1.38, 1.05, 0.85)
  b(-2.95, 1.16, -1.38, 1.13, 2.37, 0.52, '#b9492c')
  sign(-2.95, 2.09, -1.09, 1.02, 0.29, 'TELEPHONE', '#f7d891', '#252436')
  b(-2.95, 1.351, -1.049, 0.77, 0.986, 0.37, '#394455')
  b(-3.15, 1.41, -0.822, 0.109, 0.58, 0.137, '#211d29')
  for (let j = 0; j < 3; j++) {
    b(-3.15, 1.14 + j * 0.27, -0.759, 0.16, j === 1 ? 0.01 : 0.16, 0.239, '#241d25')
    for (let i = 0; i < 3; i++) b(-2.958 + i * 0.087, 1.204 + j * 0.093, -0.851, 0.063, 0.066, 0.058, '#d3c6af')
  }
  spot('phone', -2.95, 1.51, -0.91, 1.16, 2.3, 1)
  p.table(-3.04, 1.41, 2.12, 0.71, 0.51)
  for (let i = 0; i < 2; i++) {
    b(-3.49 + i * 0.571, 0.78, 1.41, 0.55, 0.54, 0.34, i ? '#673430' : '#8a5e32')
    b(-3.49 + i * 0.571, 1.09, 1.41, 0.217, 0.082, 0.109, '#49363a')
  }
}

function pd(p: Props) {
  const { b, sign, spot } = p
  p.window(0.08, 2.35)
  p.shelf(-3.66, -3.52, 1.44)
  p.shelf(1.97, -3.54, 1.24)
  sign(-2.06, 2.44, -3.734, 1.48, 0.88, 'W.P.D.', '#182941', '#f5c664')
  p.table(-1.96, -1.49, 2.88, 1.31)
  p.computer(-2.02, 0.82, -1.59, 'records')
  p.lamp(-3.08, 0.82, -1.5)
  p.table(1.96, -1.49, 2.88, 1.31, 0.86, '#739792')
  p.book(1.04, 0.86, -1.27, 'copy')

  b(2.49, 0.923, -1.39, 1.08, 0.136, 0.87, '#243147')
  b(2.49, 1, -1.39, 0.95, 0.03, 0.76, '#80ffe6', true)
  for (let i = 0; i < 3; i++) {
    b(2.32 + i * 0.19, 1.024, -1.41, 0.115, 0.027, 0.18, '#374c53', false, i * 0.26)
  }
  b(2.49, 1.36, -1.811, 0.096, 0.878, 0.094, '#33313c')
  b(2.49, 1.78, -1.579, 0.94, 0.14, 0.62, '#526573')
  b(2.49, 1.699, -1.579, 0.86, 0.04, 0.54, '#99efff', true)
  p.light(2.49, 1.49, -1.39, '#66f6ff', 1.33, 2.3)
  spot('lab', 2.49, 1.32, -1.36, 1.29, 1.14, 1.05)
  sign(2.02, 0.578, -0.81, 1.71, 0.3, 'PRINT LAB', '#263849', '#a6eac6')
  sign(-1.96, 0.55, -0.81, 1.71, 0.32, 'RECORDS', '#263849', '#a6eac6')
  p.plant(3.85, 0.53)
  p.sofa(-3.84, 1.42)
}

const rooms: Record<Place, (p: Props) => void> = { flat: apartment, lobby, office, bar, depot, pd }

export function buildRoom(id: Place) {
  const p = new Props()
  shell(p, id)
  rooms[id](p)
  p.finish()
  return p
}
