import { makeCase, motiveLead, people, motives, weapons, windows } from './case.ts'
import type { Place, Mystery } from './case.ts'

export type Report = {
  suspect: string
  weapon: string
  motive: string
  time: string
  means: string
  reason: string
  opportunity: string
}

export type Pin = { id: string; x: number; y: number; note?: string }
export type Link = { a: string; b: string; label: string }
export type Photo = { id: string; src: string; title: string; source: string; body: string }
export type Game = {
  version: 1
  seed: number
  place: Place
  found: string[]
  photos: Photo[]
  pins: Pin[]
  links: Link[]
  report: Report
  submitted: boolean
  review?: string[]
}

export function fresh(seed: number): Game {
  return {
    version: 1,
    seed,
    place: 'flat',
    found: ['brief'],
    photos: [],
    pins: [],
    links: [],
    report: { suspect: '', weapon: '', motive: '', time: '', means: '', reason: '', opportunity: '' },
    submitted: false,
  }
}

export function grade(game: Game, c: Mystery = makeCase(game.seed)) {
  const { killer, weaponIndex, culpritIndex } = c
  const r = game.report
  const exhibits = game.submitted && game.review ? game.review : game.found
  const has = (...ids: string[]) => ids.every(id => exhibits.includes(id))
  const subject = motiveLead[killer]
  const record = `record-${killer}`
  const reply = `reply-${killer}`
  const linkedMotive = has('draft', r.reason) && (has(record) || has(subject, reply))
    && ['draft', subject, record, reply].includes(r.reason)
  const entryTrail = ['entry', 'tags']
  const coatTrail = ['porter', 'coat', 'tags', 'exit']
  const linked = [entryTrail, coatTrail].some(trail => has(...trail) && trail.includes(r.opportunity))
  const tests: [string, boolean, string][] = [
    ['Suspect', r.suspect === killer, people[killer][0]],
    ['Weapon', r.weapon === weapons[weaponIndex][0], weapons[weaponIndex][0]],
    ['Motive', r.motive === motives[culpritIndex], motives[culpritIndex]],
    ['Time of death', r.time === windows[2], windows[2]],
    [
      'Means',
      has('autopsy', 'weapon', r.means) && ['weapon', 'autopsy', 'match'].includes(r.means),
      'Recover the weapon, compare it with the coroner’s report and cite either exhibit or the weapon print match.',
    ],
    [
      'Motive trail',
      linkedMotive,
      'Link the office draft to the civil record, or corroborate the relevant personal document in an interview. Cite an exhibit in that chain.',
    ],
    [
      'Opportunity',
      has(r.opportunity) && (
        (has('lift', 'match') && r.opportunity === 'match') || linked || r.opportunity === 'challenge-' + killer
      ),
      'Cite the matched weapon print, a challenged admission or a linked coat trail (lobby arrival and cloakroom book).',
    ],
  ]

  const score = tests.filter(([, pass]) => pass).length
  const verdict = !tests[0][1] ? 'Wrong suspect'
    : score === 7 ? 'Case closed'
      : score >= 5 ? 'Review required'
        : 'Insufficient proof'
  return { tests, score, verdict }
}
