import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Brush, Camera, Check, Fingerprint, Flashlight, ScanLine } from 'lucide-react'
import { people, suspects } from '../case.ts'
import { useDesk } from './desk.ts'
import { Frame } from './Frame.tsx'

function Print({ code }: { code: number }) {
  const side = code % 4
  const tilt = [-26, 19, -6, 38][side]
  const dx = [10, -10, 1, 7][side]
  const dy = [-4, 6, 12, -12][side]
  return (
    <svg viewBox="0 0 120 135" aria-label="Fingerprint" role="img" className="ridges">
      <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${tilt} 60 68)`}>
        {Array.from({ length: 16 }, (_, i) => {
          const r = i * 2.72 + 3
          const shift = 1 - i / 16
          return (
            <ellipse
              key={i} cx={60 + dx * shift} cy={66 + dy * shift} rx={r} ry={r * 1.26}
              pathLength="100" strokeDasharray={`${i % 3 === 0 ? 70 : 86} 5 7 6`}
              strokeDashoffset={(i < 6 ? 0 : Math.floor(i / 4) * 7) + code % 41}
            />
          )
        })}
      </g>
    </svg>
  )
}

const strips = 6
const finished = (1 << strips) - 1

export function Dust({ id }: { id: string }) {
  return <DustSurface key={id} id={id} />
}

function DustSurface({ id }: { id: string }) {
  const { c, close, read, equip, tool } = useDesk()
  const [armed, setArmed] = useState(tool === 'print')
  const [mask, mark] = useState(0)
  const stroke = useRef<{ pointer: number; column: number } | null>(null)
  const weapon = id === 'lift'
  const done = mask === finished
  const code = c.prints[weapon ? c.culpritIndex : 1]
  const percent = Math.round(mask.toString(2).replace(/0/g, '').length * 100 / strips)

  function column(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left - e.currentTarget.clientLeft
    return Math.min(strips - 1, Math.max(0, Math.floor(x / Math.max(1, e.currentTarget.clientWidth) * strips)))
  }

  function start(e: PointerEvent<HTMLDivElement>) {
    if (!armed || done || e.button !== 0 || stroke.current) return
    const i = column(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    stroke.current = { pointer: e.pointerId, column: i }
    mark(m => m | (1 << i))
  }

  function brush(e: PointerEvent<HTMLDivElement>) {
    if (stroke.current?.pointer !== e.pointerId) return
    const i = column(e)
    const from = Math.min(stroke.current.column, i)
    const to = Math.max(stroke.current.column, i)
    stroke.current.column = i
    mark(m => m | (((1 << (to - from + 1)) - 1) << from))
  }

  function end(e: PointerEvent<HTMLDivElement>) {
    if (stroke.current?.pointer !== e.pointerId) return
    if (e.type === 'pointerup') brush(e)
    stroke.current = null
  }

  function sweep() {
    mark(m => {
      for (let i = 0; i < strips; i++) {
        if (!(m & (1 << i))) return m | ((3 << i) & finished)
      }
      return m
    })
  }

  return (
    <Frame title={weapon ? 'Weapon surface' : 'Wine glasses'} icon={<Fingerprint />}>
      <div className="specimen" onPointerDown={start} onPointerMove={brush}
        onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
        <Print code={code} />
        {Array.from({ length: strips }, (_, i) => (
          <i key={i} aria-hidden="true" className={mask & (1 << i) ? 'brushed' : ''} style={{ left: `${i * 100 / strips}%` }} />
        ))}
        <small role="status">{weapon ? 'LIFT B' : 'LIFT A'} / {percent}%</small>
      </div>
      <p className="tip">
        {!armed ? 'A faint ridge pattern catches the light. Use powder to isolate a print.'
          : done ? 'Clean impression. Lift it with tape for comparison at Police HQ.'
            : 'Drag across the full surface to develop the print, or use the sweep button.'}
      </p>
      <div className="actions">
        {!armed ? (
          <button type="button" className="action primary" onClick={() => { equip('print'); setArmed(true) }}>
            <Fingerprint />Use print kit
          </button>
        ) : !done ? (
          <button type="button" className="action" onClick={sweep}><Brush />Sweep brush</button>
        ) : (
          <button type="button" className="action primary" onClick={() => { close(); read(id); equip('inspect') }}>
            <ScanLine />Lift print
          </button>
        )}
      </div>
    </Frame>
  )
}

export function Ticket() {
  const { c, tool, equip, read, close } = useDesk()
  const [lit, light] = useState(tool === 'uv')
  return (
    <Frame title="Damp scrap" icon={<Flashlight />}>
      <div className={`ticket-table ${lit ? 'lit' : ''}`}>
        <div><span>WB CENTRAL / LEFT LUGGAGE</span><strong>BOX {lit ? c.box : '•••'}</strong><span>14 OCT 94 • 21:08</span></div>
      </div>
      <p className="tip">
        {lit ? 'The faded ink fluoresces. The last three digits are a box number.' : 'Water has washed out the number. Try a different wavelength.'}
      </p>
      <div className="actions">
        {lit ? (
          <button type="button" className="action primary" onClick={() => { close(); read('ticket'); equip('inspect') }}>File ticket</button>
        ) : (
          <button type="button" className="action primary" onClick={() => { equip('uv'); light(true) }}><Flashlight />Use UV light</button>
        )}
      </div>
    </Frame>
  )
}

export function Watch() {
  const { c, change, close, read, equip, tip } = useDesk()
  const dial = useRef<SVGSVGElement>(null)
  const [exposing, busy] = useState(false)

  async function photograph() {
    if (exposing || !dial.current) return
    busy(true)
    try {
      const copy = dial.current.cloneNode(true) as SVGSVGElement
      copy.removeAttribute('xmlns')
      copy.setAttribute('width', '360')
      copy.setAttribute('height', '360')
      const data = new XMLSerializer().serializeToString(copy)
      const image = new Image()
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(data)}`
      await image.decode()
      if (!dial.current) return

      const photo = document.createElement('canvas')
      photo.width = 500
      photo.height = 360
      const ctx = photo.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D unavailable')
      ctx.fillStyle = '#142d39'
      ctx.fillRect(0, 0, 500, 360)
      ctx.drawImage(image, 70, 0, 360, 360)
      ctx.fillStyle = '#fdce7c'
      ctx.font = 'bold 15px monospace'
      ctx.fillText('WPD  /  3B', 12, 340)
      const src = photo.toDataURL('image/jpeg', 0.82)
      change(g => ({ ...g, photos: [...g.photos.filter(p => p.id !== 'watch'), { id: 'watch', src, ...c.evidence.watch }] }))
    } catch {
      if (dial.current) tip('Recorded the stopped time without an image.')
    }
    if (dial.current) {
      close()
      read('watch')
      equip('inspect')
    }
  }

  return (
    <Frame title="Broken wristwatch" icon={<Camera />}>
      <div className="watch">
        <svg ref={dial} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"
          role="img" aria-label="Cracked wristwatch stopped at 9:43">
          <rect x="67" width="46" height="180" fill="#82452d" />
          <circle cx="90" cy="90" r="59" fill="#f0dfbc" stroke="#cc924b" strokeWidth="7" />
          {Array.from({ length: 60 }, (_, i) => (
            <path key={i} d={`M90 38v${i % 5 ? 4 : 10}`} stroke="#282536" strokeWidth={i % 5 ? 1 : 3}
              transform={`rotate(${i * 6} 90 90)`} />
          ))}
          <path d="M90 90V57" transform="rotate(291.5 90 90)" stroke="#302732" strokeWidth="5" />
          <path d="M90 90V46" transform="rotate(258 90 90)" stroke="#141728" strokeWidth="3" />
          <path d="M128 50l-17 32 12 4-23 33 1 19m10-56-21-12-9-26m42 42 21 10" stroke="#a28d75" fill="none" />
        </svg>
      </div>
      <p className="tip">The mechanism has stopped. Record both hands for the timeline.</p>
      <div className="actions">
        <button type="button" className="action primary" disabled={exposing} onClick={photograph}>
          <Camera />Photograph dial
        </button>
      </div>
    </Frame>
  )
}

export function Lab() {
  const { c, game, read } = useDesk()
  const samples = ['glass', 'lift'].filter(id => game.found.includes(id))
  const [selection, choose] = useState('')
  const [suspect, pick] = useState(-1)
  const [miss, mismatch] = useState<{ sample: string; suspect: number }>()
  const sample = samples.includes(selection) ? selection : samples.at(-1)
  const correct = sample === 'lift' ? c.culpritIndex : 1

  return (
    <Frame title="Fingerprint bench" icon={<Fingerprint />}>
      {!sample ? <p className="tip">No samples in evidence. Dust a drinking glass or the weapon with your print kit first.</p> : (
        <>
          <div className="tabs">
            {samples.map(id => (
              <button type="button" key={id} className={sample === id ? 'chosen' : ''} aria-pressed={sample === id}
                onClick={() => { choose(id); mismatch(undefined) }}>{id === 'glass' ? 'A / Glass' : 'B / Weapon'}</button>
            ))}
          </div>
          <div className="light-box">
            <div><Print code={c.prints[correct]} />Unknown lift</div>
            {suspect < 0 ? (
              <div className="blank-card"><Fingerprint />Select a reference</div>
            ) : <div><Print code={c.prints[suspect]} />{people[suspects[suspect]][0]}</div>}
          </div>
          <p className="tip" role="status">
            {miss?.sample === sample && miss.suspect === suspect
              ? 'Ridge mismatch. Try another reference card.' : 'Compare the tilt of the ridges and the centre of the whorl.'}
          </p>
          <div className="actions">
            <select aria-label="Reference card" value={suspect} onChange={e => { pick(Number(e.target.value)); mismatch(undefined) }}>
              <option value={-1} disabled>Reference card…</option>
              {suspects.map((p, i) => <option key={p} value={i}>{people[p][0]}</option>)}
            </select>
            <button type="button" className="action primary" disabled={suspect < 0} onClick={() => {
              if (correct === suspect) read(sample === 'lift' ? 'match' : 'visitor')
              else mismatch({ sample, suspect })
            }}><Check />Compare prints</button>
          </div>
        </>
      )}
    </Frame>
  )
}
