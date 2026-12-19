import { useLayoutEffect, useRef, useState } from 'react'
import { Check, ClipboardList, RotateCcw, Share2, Shield, Stamp, X } from 'lucide-react'
import { caseNumber, motives, people, suspects, weapons, windows } from '../case.ts'
import type { Mystery } from '../case.ts'
import { grade } from '../game.ts'
import type { Report as Fields } from '../game.ts'
import { useDesk } from './desk.ts'
import { Frame } from './Frame.tsx'

type Choice = [value: string, name: string]
type Field = [key: keyof Fields, title: string, choices: Choice[]]

const options = (values: readonly string[]): Choice[] => values.map(value => [value, value])

function Reconstruction({ c }: { c: Mystery }) {
  const { killer, culpritIndex, tags, cards, weaponIndex, box } = c
  return (
    <p className="reconstruction">
      <b>Reconstruction / 14 October</b><br />
      {people[killer][0]} phoned from Central at 21:12, entered Calder Court wearing coat tag {tags[culpritIndex]} and
      met Arthur over file C{cards[culpritIndex]}. The {weapons[weaponIndex][0].toLowerCase()} struck at 21:43.
      The visitor left at 21:52 and hid the parcel in box {box} at 22:04.<br />
      <b>Motive:</b> {motives[culpritIndex]}.
    </p>
  )
}

export function Report() {
  const { game, c, entries, change, stamp, close, share, returnTitle } = useDesk()
  const [confirm, ask] = useState(false)
  const [reveal, setReveal] = useState(false)
  const paper = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    paper.current?.parentElement?.scrollTo(0, 0)
  }, [game.submitted])

  const data = game.report
  const result = grade(game, c)
  const perfect = result.score === 7
  const done = Object.values(data).filter(Boolean).length
  const exhibits: Choice[] = game.found.filter(id => id !== 'brief' && entries[id]).map(id => [id, entries[id].title])
  const rows: Field[] = [
    ['suspect', 'Suspect', suspects.map(p => [p, people[p][0]])],
    ['weapon', 'Weapon', options(weapons.map(w => w[0]))],
    ['motive', 'Motive', options(motives)],
    ['time', 'Time of death', options(windows)],
    ['means', 'Means', exhibits],
    ['reason', 'Motive', exhibits],
    ['opportunity', 'Opportunity', exhibits],
  ]

  function field([key, title, choices]: Field, i: number) {
    const isExhibit = i >= 4
    const placeholder = isExhibit ? (choices.length ? 'Attach exhibit' : 'No exhibits yet') : 'Select…'
    return (
      <label key={key} className="report-field">
        <span>0{i + 1} / {title}</span>
        <select
          value={data[key]} aria-label={isExhibit ? `Evidence: ${title}` : title}
          onChange={e => {
            const value = e.target.value
            ask(false)
            change(g => ({ ...g, report: { ...g.report, [key]: value } }))
          }}
        >
          <option value="">{placeholder}</option>
          {choices.map(([value, name]) => <option value={value} key={value}>{name}</option>)}
        </select>
      </label>
    )
  }

  function submit() {
    if (done !== 7) return
    stamp()
    ask(false)
    change(g => ({ ...g, submitted: true, review: [...g.found] }))
  }

  function revise() {
    setReveal(false)
    ask(false)
    change(g => ({ ...g, submitted: false, review: undefined }))
  }

  return (
    <Frame title={game.submitted ? 'Review notice' : 'Case report'} icon={<ClipboardList />} kind="report">
      <div className="paper form-paper" ref={paper}>
        <div className="letterhead">
          <Shield /><strong>Major Crimes</strong><small>FORM 17-B / {caseNumber(game.seed)}</small>
        </div>
        {game.submitted ? (
          <>
            <div className="verdict">
              <h2>Findings: {result.score} / 7</h2>
              <div className={`file-stamp ${perfect ? 'pass' : ''}`}>{result.verdict}</div>
            </div>
            {result.tests.map(([label, pass, hint], i) => {
              const [key, , choices] = rows[i]
              const selected = choices.find(([value]) => value === data[key])?.[1]
              const feedback = pass ? null : i > 3 ? hint : reveal ? `Correction: ${hint}` : 'Not supported by the case.'
              return (
                <div className={`review-line ${pass ? 'pass' : ''}`} key={label}>
                  <b>{pass ? <Check /> : <X />} {label}</b>
                  <span>{selected}{feedback && <small>{feedback}</small>}</span>
                </div>
              )
            })}
            {perfect || reveal ? <Reconstruction c={c} /> : (
              <button type="button" className="reveal" onClick={() => setReveal(true)}>Reveal reconstruction (spoilers)</button>
            )}
          </>
        ) : (
          <>
            <h2>Homicide referral</h2>
            <p>Decedent: Arthur Bennett • 14 OCT 1994</p>
            <div className="field-grid">{rows.slice(0, 4).map(field)}</div>
            <h3>Supporting exhibits</h3>
            <p>Cite one exhibit per line. The reviewer will check related files in your casebook too.</p>
            {rows.slice(4).map((row, i) => field(row, i + 4))}
          </>
        )}
      </div>
      <div className="actions">
        {game.submitted ? (
          <>
            <button type="button" className="action" onClick={share}><Share2 />Share case</button>
            <button type="button" className="action" onClick={revise}><RotateCcw />Revise</button>
            <button type="button" className="action primary" onClick={perfect ? returnTitle : close}>
              {perfect ? 'Main menu' : 'Investigate'}
            </button>
          </>
        ) : confirm ? (
          <>
            <span>Send for grading?</span>
            <button type="button" className="action" onClick={() => ask(false)}>Cancel</button>
            <button type="button" className="action primary" disabled={done !== 7} onClick={submit}><Stamp />Stamp &amp; submit</button>
          </>
        ) : (
          <>
            <span>{done}/7 fields</span>
            <button type="button" className="action" onClick={close}>Save draft</button>
            <button type="button" className="action primary" disabled={done !== 7} onClick={() => ask(true)}><Stamp />File report</button>
          </>
        )}
      </div>
    </Frame>
  )
}
