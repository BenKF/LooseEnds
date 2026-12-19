import { useLayoutEffect, useRef } from 'react'

const width = 240
const height = 127

function glyph(g: CanvasRenderingContext2D, letter: string, x: number, y: number, w: number) {
  const stem = 14
  const h = 56
  const rect = (u: number, v: number, a: number, b: number) => g.fillRect(x + u, y + v, a, b)
  const side = (u: number, top: number, bottom: number) => rect(u, top, stem, bottom - top)
  const terraces = (rows: number[]) => {
    for (const v of rows) {
      rect(6, v, w - 12, 12)
      rect(3, v + 2, w - 6, 8)
    }
  }

  switch (letter) {
    case 'L':
      side(0, 0, h)
      rect(0, h - 12, w, 12)
      break
    case 'O':
      terraces([0, h - 12])
      side(0, 5, h - 5)
      side(w - stem, 5, h - 5)
      break
    case 'S':
      terraces([0, 22, 44])
      side(0, 5, 29)
      side(w - stem, 27, h - 5)
      side(w - stem, 5, 17)
      side(0, h - 17, h - 5)
      break
    case 'E':
      side(0, 0, h)
      rect(0, 0, w, 12)
      rect(0, 22, w - 4, 12)
      rect(0, h - 12, w, 12)
      break
    case 'N':
      side(0, 0, h)
      side(w - stem, 0, h)
      for (let j = 0; j < 14; j++) rect(10 + j * 2, Math.floor(j * 2.5), 6, 23)
      break
    case 'D':
      side(0, 0, h)
      side(w - stem, 5, h - 5)
      for (const v of [0, h - 12]) {
        rect(0, v, w - 6, 12)
        rect(0, v + 2, w - 3, 8)
      }
      break
  }
}

function word(g: CanvasRenderingContext2D, text: string, y: number, main: string, rim: string) {
  const w = text.length === 5 ? 43 : 55
  for (const off of [5, 3, 0]) {
    g.fillStyle = off === 5 ? '#050b13' : off === 3 ? rim : main
    for (let i = 0; i < text.length; i++) glyph(g, text[i], 1 + i * (w + 5), y + off, w)
  }
}

function printLogo(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')
  if (!g) return
  g.clearRect(0, 0, width, height)
  word(g, 'LOOSE', 1, '#f5e8c9', '#9c8a71')
  word(g, 'ENDS', 63, '#ef4935', '#8d271f')

  let seed = 737
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
  g.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 2650; i++) {
    g.fillStyle = i % 19 === 0 ? '#0b1019b0' : i % 3 ? '#301a1329' : '#fff6bd35'
    g.fillRect(Math.floor(rand() * width), Math.floor(rand() * height), 1 + (i % 21 === 0 ? Math.floor(rand() * 4) : 0), 1)
  }
  g.globalCompositeOperation = 'source-over'
}

export function Logo() {
  const logo = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (logo.current) printLogo(logo.current)
  }, [])
  return (
    <h1 className="logo">
      <canvas ref={logo} width={width} height={height} role="img" aria-label="Loose Ends">Loose Ends</canvas>
    </h1>
  )
}
