import { createContext, useContext } from 'react'
import type { Entry, Mystery, Place, Tool } from '../case.ts'
import type { Game } from '../game.ts'

export type Page =
  | 'brief' | 'file' | 'book' | 'board' | 'map' | 'index' | 'report'
  | 'pause' | 'help' | 'settings' | 'new' | 'dust' | 'ticket' | 'watch'
  | 'drawer' | 'home' | 'work' | 'records' | 'lab' | 'cctv' | 'lockers' | 'interview'

export type Layer = { page: Page; id?: string }
export type Exhibit = Entry & { src?: string }

export type Session = {
  game: Game
  c: Mystery
  entries: Record<string, Exhibit>
  tool: Tool
  equip: (t: Tool) => void
  change: (fn: (game: Game) => Game) => void
  open: (page: Page, id?: string) => void
  close: () => void
  clear: () => void
  travel: (place: Place) => void
  inspect: (id: string) => void
  collect: (id: string) => void
  read: (id: string) => void
  pin: (id: string) => void
  tip: (message: string) => void
  stamp: () => void
  returnTitle: () => void
  share: () => void
}

export const Desk = createContext<Session | null>(null)

export function useDesk() {
  return useContext(Desk)!
}

export const boardWidth = 2040
export const boardHeight = 1450
export const cardWidth = 184
export const cardHeight = 136

export function nextPin(g: Game, id: string, note?: string) {
  let i = 0
  const point = (i: number) => {
    const slot = i < 32 ? Math.floor(i % 16 / 4) * 8 + i % 4 + (i >= 16 ? 4 : 0) : i
    const column = slot % 8
    const row = Math.floor(slot / 8)
    return { x: 42 + column * 245 + (row % 2) * 14, y: 48 + row * 191 + (column % 2) * 44 }
  }
  while (i < 55) {
    const { x, y } = point(i)
    if (!g.pins.some(p => Math.abs(p.x - x) < cardWidth && Math.abs(p.y - y) < cardHeight)) break
    i++
  }
  return { id, ...point(i), note }
}
