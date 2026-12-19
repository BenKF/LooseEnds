import { ids, makeCase, motives, suspects, weapons, windows } from './case.ts'
import type { Place } from './case.ts'
import type { Game, Link, Photo, Pin, Report } from './game.ts'

export const slot = 'loose-ends:case:v1'
export const optionsKey = 'loose-ends:settings:v1'

export type Options = { sound: boolean; markers: boolean; motion: boolean; sensitivity: number }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const isPlace = (value: unknown): value is Place => ids.some(place => place === value)

export function loadOptions(): Options {
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const fallback = { sound: true, markers: true, motion: !reducedMotion, sensitivity: 1 }
  try {
    const data: unknown = JSON.parse(localStorage.getItem(optionsKey) || 'null')
    if (isRecord(data) && typeof data.sound === 'boolean' && typeof data.markers === 'boolean'
      && typeof data.motion === 'boolean' && isNumber(data.sensitivity)) {
      return {
        sound: data.sound,
        markers: data.markers,
        motion: data.motion,
        sensitivity: Math.max(0.4, Math.min(2, data.sensitivity)),
      }
    }
  } catch {
    return fallback
  }
  return fallback
}

export function valid(seed: number) {
  return Number.isInteger(seed) && seed >= 1 && seed <= 999999
}

const stills = new Set(['watch', 'early', 'entry', 'exit'])
const pictureData = /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/]+={0,2}$/i
const weaponNames = weapons.map(weapon => weapon[0])

function photosFrom(values: unknown[]): Photo[] {
  const photos = new Map<string, Photo>()
  for (const value of values) {
    if (!isRecord(value)) continue
    const { id, src, title, source, body } = value
    if (typeof id === 'string' && (id.startsWith('photo-') || stills.has(id))
      && typeof src === 'string' && pictureData.test(src)
      && typeof title === 'string' && typeof source === 'string' && typeof body === 'string') {
      photos.set(id, { id, src, title, source, body })
    }
  }
  return [...photos.values()]
}

function knownIds(values: unknown[], allowed: ReadonlySet<string>): string[] {
  return [...new Set(values.filter((id): id is string => typeof id === 'string' && allowed.has(id)))]
}

function pinsFrom(values: unknown[], found: string[]): Pin[] {
  const pins = new Map<string, Pin>()
  for (const value of values) {
    if (!isRecord(value)) continue
    const { id, x, y, note } = value
    if (typeof id !== 'string' || !isNumber(x) || !isNumber(y) || x < 0 || y < 0) continue
    if (id.startsWith('note-') && typeof note === 'string' && note.trim()) pins.set(id, { id, x, y, note })
    else if (found.includes(id)) pins.set(id, { id, x, y })
  }
  return [...pins.values()]
}

function linksFrom(values: unknown[], pins: Pin[]): Link[] {
  const ids = new Set(pins.map(pin => pin.id))
  const links = new Map<string, Link>()
  for (const value of values) {
    if (!isRecord(value)) continue
    const { a, b, label } = value
    if (typeof a === 'string' && typeof b === 'string' && a !== b && ids.has(a) && ids.has(b) && typeof label === 'string') {
      links.set(JSON.stringify([a, b].sort()), { a, b, label })
    }
  }
  return [...links.values()]
}

function reportFrom(data: Record<string, unknown>, found: string[]): Report {
  const chosen = (value: unknown, choices: readonly string[]) => choices.find(choice => choice === value) ?? ''
  const exhibits = found.filter(id => id !== 'brief')
  return {
    suspect: chosen(data.suspect, suspects),
    weapon: chosen(data.weapon, weaponNames),
    motive: chosen(data.motive, motives),
    time: chosen(data.time, windows),
    means: chosen(data.means, exhibits),
    reason: chosen(data.reason, exhibits),
    opportunity: chosen(data.opportunity, exhibits),
  }
}

export function loadGame(): Game | null {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(slot) || 'null')
    if (!isRecord(data) || data.version !== 1 || !isNumber(data.seed) || !valid(data.seed) || !isPlace(data.place)
      || !isRecord(data.report) || !Array.isArray(data.found) || !Array.isArray(data.photos)
      || !Array.isArray(data.pins) || !Array.isArray(data.links)) return null
    const { seed, place } = data
    const photos = photosFrom(data.photos)
    const keys = new Set([...Object.keys(makeCase(seed).evidence), ...photos.map(photo => photo.id)])
    const found = knownIds(data.found, keys)
    if (!found.includes('brief')) return null
    const pins = pinsFrom(data.pins, found)
    const links = linksFrom(data.links, pins)
    const report = reportFrom(data.report, found)
    const submitted = data.submitted === true && Object.values(report).every(Boolean)
    const review = submitted ? (Array.isArray(data.review) ? knownIds(data.review, keys) : [...found]) : undefined
    return { version: 1, seed, place, found, photos, pins, links, report, submitted, review }
  } catch {
    return null
  }
}

export function store(key: string, data: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function requestedSeed() {
  if (typeof location === 'undefined') return undefined
  const seed = Number(new URL(location.href).searchParams.get('case'))
  return valid(seed) ? seed : undefined
}
