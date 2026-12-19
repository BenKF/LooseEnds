import { Kit } from './kit.ts'

export class Props extends Kit {
  window(x: number, w: number) {
    const { b, art, rand } = this
    art(x, 2.01, -3.914, w, 2.38, (g, a, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#092340')
      sky.addColorStop(0.68, '#518ea7')
      sky.addColorStop(1, '#bc7985')
      g.fillStyle = sky
      g.fillRect(0, 0, a, h)

      const skyline = ['#294969', '#162e4c', '#101e33']
      const windows = ['#9cdaec', '#f3b169', '#3b6b81', '#5c7b9c']
      for (let layer = 0; layer < skyline.length; layer++) {
        for (let u = -6; u < a;) {
          const m = 14 + Math.floor(rand() * 36)
          const v = Math.floor((0.06 + layer * 0.23 + rand() * 0.35) * h)
          g.fillStyle = skyline[layer]
          g.fillRect(u, v, m, h)
          g.fillRect(u + 4, v - 5, 9, 6)
          g.fillRect(u + 6, v - 16, 1, 16)
          for (let i = u + 3; i < u + m - 3; i += 6) {
            for (let j = v + 5; j < h; j += 7) {
              if (rand() < 0.48) {
                g.fillStyle = windows[Math.floor(rand() * windows.length)]
                g.fillRect(i, j, 3, 4)
              }
            }
          }
          u += m + Math.floor(rand() * 6)
        }
      }
      g.fillStyle = '#acdaff61'
      for (let i = 0; i < a * 1.45; i++) {
        g.fillRect(Math.floor(rand() * a), Math.floor(rand() * h), 1, 1 + Math.floor(rand() * 6))
      }
    })

    for (const j of [-0.5, 0, 0.5]) b(x + w * j, 2, -3.86, 0.065, 2.48, 0.1, '#33272e')
    for (const y of [0.83, 2.28, 3.18]) b(x, y, -3.86, w + 0.12, 0.07, 0.1, '#382936')
    b(x, 0.77, -3.79, w + 0.23, 0.09, 0.33, '#97604a')
    for (let j = 0; j < 6; j++) b(x, 3.12 - j * 0.09, -3.74, w + 0.14, 0.042, 0.1, '#684c47')
    for (const j of [-0.41, 0.41]) b(x + w * j, 2.87, -3.71, 0.012, 0.53, 0.015, '#b5ae98')
    this.light(x, 2.03, -3.28, '#76cfff', 6, 6)
  }

  plant(x: number, z: number) {
    const { b, rand } = this
    this.block(x, z, 0.43, 0.43)
    this.shadow(x, z, 1, 1)
    b(x, 0.21, z, 0.35, 0.42, 0.35, '#a35a40')
    b(x, 0.42, z, 0.41, 0.1, 0.41, '#df8051')
    b(x, 0.48, z, 0.33, 0.04, 0.33, '#3f2531')
    const leaves = ['#59764b', '#91ac64', '#357266', '#254c40']
    for (let i = 0; i < 15; i++) {
      const angle = i * 2.4
      const dx = Math.sin(angle)
      const dz = Math.cos(angle)
      const h = 0.35 + rand() * 0.64
      for (let j = 0; j < 4; j++) {
        b(x + dx * j * 0.092, 0.49 + j * h / 3, z + dz * j * 0.092, 0.125, h / 3 + 0.01, 0.13, leaves[i % 4])
      }
    }
  }

  table(x: number, z: number, w: number, d: number, h = 0.82, wood = '#985132') {
    const { b } = this
    this.shadow(x, z, w * 1.5, d * 1.55)
    this.block(x, z, w, d)
    b(x, h - 0.067, z, w, 0.134, d, wood)
    b(x, h - 0.164, z, w - 0.09, 0.06, d - 0.085, '#56312c')
    for (const a of [-1, 1]) {
      for (const s of [-1, 1]) {
        b(x + a * (w / 2 - 0.11), (h - 0.16) / 2, z + s * (d / 2 - 0.11), 0.115, h - 0.16, 0.115, '#492930')
      }
    }
  }

  book(x: number, y: number, z: number, id: string) {
    const { b } = this
    b(x, y + 0.025, z, 0.51, 0.05, 0.35, '#663434')
    for (const i of [-1, 1]) {
      b(x + 0.12 * i, y + 0.06, z, 0.227, 0.04, 0.32, '#ffe4af')
      for (let j = 0; j < 5; j++) {
        b(x + 0.12 * i, y + 0.084, z - 0.09 + j * 0.038, 0.16, 0.004, 0.009, '#836456')
      }
    }
    b(x, y + 0.08, z + 0.09, 0.016, 0.011, 0.27, '#9b2834')
    this.spot(id, x, y + 0.13, z, 0.64, 0.36, 0.49)
  }

  phone(x: number, y: number, z: number) {
    const { b } = this
    b(x, y + 0.06, z, 0.49, 0.12, 0.32, '#282330')
    b(x, y + 0.135, z - 0.09, 0.44, 0.06, 0.08, '#443942')
    for (const s of [-1, 1]) b(x + s * 0.18, y + 0.13, z - 0.085, 0.085, 0.1, 0.115, '#28232e')
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        b(x + i * 0.05 - 0.06, y + 0.13, z + 0.006 + j * 0.039, 0.04, 0.02, 0.028, '#ad9b84')
      }
    }
    b(x + 0.17, y + 0.135, z + 0.07, 0.055, 0.02, 0.031, '#ff5b39', true)
    this.spot('call', x, y + 0.16, z, 0.58, 0.42, 0.41)
  }

  computer(x: number, y: number, z: number, id: string) {
    const { b } = this
    b(x, y + 0.09, z, 0.88, 0.18, 0.55, '#a09685')
    b(x + 0.23, y + 0.1, z + 0.278, 0.27, 0.025, 0.01, '#2e2830')
    b(x - 0.32, y + 0.1, z + 0.279, 0.05, 0.036, 0.012, '#6afaac', true)
    b(x, y + 0.25, z, 0.45, 0.15, 0.38, '#655d55')
    b(x, y + 0.55, z - 0.075, 0.65, 0.49, 0.51, '#958877')
    b(x, y + 0.55, z + 0.11, 0.78, 0.61, 0.27, '#ddccb0')
    b(x, y + 0.56, z + 0.245, 0.655, 0.49, 0.028, '#453e42')
    b(x, y + 0.56, z + 0.264, 0.61, 0.44, 0.018, '#082e30', true)
    const lineWidths = [0.42, 0.34, 0.22, 0.13]
    for (let i = 0; i < 9; i++) {
      const width = lineWidths[i % lineWidths.length]
      b(x - 0.25 + width / 2, y + 0.73 - 0.04 * i, z + 0.277, width, 0.012, 0.009, i % 3 ? '#51c19a' : '#a2ebae', true)
    }
    b(x, y + 0.027, z + 0.44, 0.72, 0.054, 0.225, '#ada28c')
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 4; j++) {
        b(x - 0.303 + i * 0.055, y + 0.059, z + 0.37 + j * 0.047, 0.048, 0.025, 0.04, '#e8d9c0')
      }
    }
    this.spot(id, x, y + 0.51, z + 0.21, 0.96, 1, 0.9)
    this.light(x, y + 0.66, z + 0.53, '#5dffd1', 0.72, 1.7)
  }

  lamp(x: number, y: number, z: number, tall = false) {
    const { b } = this
    const a = y + (tall ? 1.4 : 0.48)
    b(x, y + 0.04, z, 0.29, 0.08, 0.29, '#9a5f2e')
    b(x, (a + y) / 2, z, 0.048, a - y, 0.048, '#c47938')
    for (let j = 0; j < 4; j++) {
      const size = 0.49 - 0.045 * j
      b(x, a + 0.095 * j, z, size, 0.098, size, j === 0 ? '#ffbd58' : '#ffdf93', true)
    }
    b(x, a + 0.36, z, 0.11, 0.08, 0.11, '#df9c47')
    this.light(x, a - 0.12, z, '#ffac54', 3.85, 4.6)
    if (tall) this.block(x, z, 0.33, 0.33)
  }

  shelf(x: number, z: number, w = 1.6) {
    const { b, rand } = this
    this.block(x, z, w, 0.45)
    b(x, 1.32, z, w, 2.64, 0.36, '#4c3030')
    const covers = ['#794442', '#b18040', '#416460', '#c2a476', '#374655', '#713f2e']
    for (let i = 0; i < 6; i++) {
      const y = 0.2 + i * 0.47
      b(x, y, z + 0.07, w + 0.05, 0.063, 0.45, '#996045')
      if (i === 5) continue
      for (let a = -w / 2 + 0.09; a < w / 2 - 0.12; a += 0.112) {
        if (rand() < 0.12) continue
        const h = 0.2 + 0.18 * rand()
        b(x + a, y + 0.04 + h / 2, z + 0.19, 0.098, h, 0.19, covers[Math.floor(rand() * covers.length)])
        b(x + a, y + 0.08 + h * 0.63, z + 0.288, 0.089, 0.017, 0.012, '#edd39b')
      }
    }
    for (const s of [-1, 1]) b(x + s * (w / 2 - 0.026), 1.31, z + 0.09, 0.07, 2.64, 0.45, '#714031')
  }

  sofa(x: number, z: number) {
    const { b } = this
    this.block(x, z, 1, 2.8)
    this.shadow(x, z, 1.8, 3.7)
    b(x, 0.27, z, 1, 0.41, 2.75, '#1a3940')
    b(x - 0.37, 0.7, z, 0.26, 0.93, 2.76, '#305358')
    for (const s of [-1, 1]) b(x, 0.53, z + s * 1.29, 1.12, 0.6, 0.22, '#326365')
    for (const i of [-1, 0, 1]) {
      b(x + 0.14, 0.53, z + i * 0.795, 0.79, 0.24, 0.77, '#477779')
      b(x - 0.16, 0.88, z + i * 0.795, 0.23, 0.64, 0.77, '#386468')
    }
    b(x + 0.08, 0.8, z - 0.77, 0.3, 0.44, 0.45, '#c28440', false, 0.32, -0.17)
    b(x + 0.08, 0.82, z + 0.74, 0.29, 0.5, 0.5, '#c75439', false, -0.24, -0.22)
  }

  person(id: string, x: number, z: number, skin: string, hair: string, coat: string, style: number) {
    const { b } = this
    this.block(x, z, 0.58, 0.46)
    this.shadow(x, z, 1.1, 0.88)
    for (const s of [-1, 1]) {
      b(x + s * 0.125, 0.4, z, 0.21, 0.69, 0.25, '#263042')
      b(x + s * 0.125, 0.08, z + 0.055, 0.23, 0.16, 0.36, '#241e29')
      b(x + s * 0.31, 1.055, z, 0.151, 0.54, 0.29, coat)
      b(x + s * 0.31, 0.79, z, 0.15, 0.09, 0.29, '#dbcbaa')
      b(x + s * 0.31, 0.69, z, 0.138, 0.14, 0.2, skin)
    }
    b(x, 1, z, 0.48, 0.65, 0.33, coat)
    b(x, 1.195, z + 0.174, 0.16, 0.26, 0.028, '#ffeccc')
    b(x, 1.14, z + 0.195, 0.056, 0.3, 0.02, style % 2 ? '#9d3731' : '#2a4c4f')
    b(x, 0.76, z + 0.006, 0.49, 0.075, 0.34, '#2e2230')
    b(x, 0.76, z + 0.18, 0.09, 0.054, 0.015, '#dbac63')
    b(x, 1.33, z, 0.2, 0.18, 0.2, skin)
    this.face(x, z, skin, hair, coat, style)
    this.spot(id, x, 1.4, z, 0.8, 1.3, 0.61, 1.2)
  }

  private face(x: number, z: number, skin: string, hair: string, coat: string, style: number) {
    const { b } = this
    b(x, 1.565, z, 0.42, 0.42, 0.395, skin)
    b(x, 1.78, z - 0.02, 0.46, 0.112, 0.455, hair)
    b(x, 1.695, z + 0.19, 0.18, 0.105, 0.068, hair)
    b(x, 1.62, z - 0.16, 0.46, 0.28, 0.153, hair)
    for (const s of [-1, 1]) {
      b(x + s * 0.104, 1.566, z + 0.205, 0.056, 0.049, 0.021, '#251e29')
      b(x + s * 0.104, 1.635, z + 0.209, 0.085, 0.024, 0.026, hair)
      b(x + s * 0.218, 1.52, z, 0.062, 0.088, 0.09, skin)
      b(x + s * 0.21, 1.665, z - 0.022, 0.061, 0.164, 0.39, hair)
      if (style === 2 || style === 3) b(x + s * 0.22, 1.47, z - 0.05, 0.092, 0.47, 0.32, hair)
      if (style === 0 || style === 3) {
        b(x + s * 0.103, 1.56, z + 0.218, 0.147, 0.015, 0.031, '#47343a')
        b(x + s * 0.103, 1.525, z + 0.216, 0.123, 0.013, 0.028, '#47343a')
      }
    }
    b(x, 1.509, z + 0.211, 0.051, 0.064, 0.048, skin)
    b(x, 1.435, z + 0.207, 0.098, 0.021, 0.026, '#873529')
    if (style === 0 || style === 1) b(x, 1.468, z + 0.215, 0.16, 0.036, 0.036, hair)
    if (style === 1 || style === 4) {
      b(x, 1.797, z, 0.49, 0.145, 0.48, coat)
      b(x, 1.751, z + 0.238, 0.5, 0.043, 0.234, '#262335')
      b(x, 1.803, z + 0.243, 0.099, 0.062, 0.022, '#fbce6d')
    }
  }
}
