import { useState } from 'react'
import { BookOpen, FolderOpen, LogOut, Maximize, Menu, Play, Settings, Share2, Shuffle } from 'lucide-react'
import { caseNumber } from '../case.ts'
import { requestedSeed, valid } from '../save.ts'
import type { Options } from '../save.ts'
import { useDesk } from './desk.ts'
import { Frame } from './Frame.tsx'

const manual = [
  [
    '01 / Work the scene',
    'Drag to look around. Walk with WASD or the touch arrows. Click a diamond, or aim with the arrow keys and press E. The room index (I) also lists every object. No warrants or time limits.',
  ],
  [
    '02 / Use your tools',
    '1 Inspect • 2 Print kit • 3 UV light • 4 Camera. Drag powder over suspected prints. Check damp paper under UV. With the camera, click the scene to save a picture; switch back to inspect after.',
  ],
  [
    '03 / Follow the trail',
    'Travel with Map (M). Compare lifted prints at HQ. Match names, file numbers and times. Ask for an alibi before presenting a contradiction. A print by itself doesn’t tell you when someone was there.',
  ],
  [
    '04 / Join the dots',
    'N opens your searchable casebook and timeline. Pin files to the board (B). Drag cards, add notes or choose Connect and click two cards. Click the + on their string to label it.',
  ],
  [
    '05 / File a report',
    'R opens your draft. Identify the suspect, weapon, motive and time of death. Cite exhibits that prove means, motive and opportunity. The reviewer checks the files behind your citations. You can revise a rejected report.',
  ],
  [
    '06 / Save and share',
    'Esc goes back or pauses. One case saves automatically on this browser. Share case copies a link to the same mystery, never your notes or solution.',
  ],
]

export function Help() {
  const { close } = useDesk()
  return (
    <Frame title="How to play" icon={<BookOpen />} kicker="Detective’s field manual">
      {manual.map(([title, body]) => <section key={title} className="help-line"><h3>{title}</h3><p>{body}</p></section>)}
      <div className="actions"><button type="button" className="action primary" onClick={close}>Got it</button></div>
    </Frame>
  )
}

type SettingsProps = { options: Options; set: (options: Options) => void; full: boolean; toggle: () => void }
const switches = [
  ['sound', 'Sound & rain ambience'], ['markers', 'Interaction markers'], ['motion', 'Animated title rain'],
] as const

export function SettingsPanel({ options, set, full, toggle }: SettingsProps) {
  const { close } = useDesk()
  return (
    <Frame title="Settings" kicker="Loose Ends" icon={<Settings />}>
      {switches.map(([key, label]) => (
        <label className="setting" key={key}>
          {label}<input type="checkbox" checked={options[key]} onChange={e => set({ ...options, [key]: e.target.checked })} />
        </label>
      ))}
      <label className="setting">
        Look sensitivity • {options.sensitivity.toFixed(1)}
        <input type="range" min={0.4} max={2} step={0.1} value={options.sensitivity}
          onChange={e => set({ ...options, sensitivity: Number(e.target.value) })} />
      </label>
      <button type="button" className="row" onClick={toggle}><Maximize />{full ? 'Exit fullscreen' : 'Fullscreen'}</button>
      <div className="actions"><button type="button" className="action primary" onClick={close}>Done</button></div>
    </Frame>
  )
}

export function Pause() {
  const { open, share, returnTitle, game, close } = useDesk()
  return (
    <Frame title="Investigation paused" kind="game-menu" icon={<Menu />}>
      <button type="button" className="row" onClick={close}><Play />Resume</button>
      <button type="button" className="row" onClick={() => open('help')}><BookOpen />How to play</button>
      <button type="button" className="row" onClick={() => open('settings')}><Settings />Settings</button>
      <button type="button" className="row" onClick={share}><Share2 />Share case</button>
      <button type="button" className="row" onClick={returnTitle}><LogOut />Main menu</button>
      <p className="tip">{caseNumber(game.seed)} • {game.found.length - 1} exhibits in your casebook</p>
    </Frame>
  )
}

const randomCase = () => 1 + Math.floor(Math.random() * 999999)

export function NewCase({ start }: { start: (seed: number) => void }) {
  const { game, close } = useDesk()
  const [value, input] = useState(() => String(requestedSeed() ?? randomCase()))
  return (
    <Frame title="New investigation" icon={<FolderOpen />} kicker="The Last Appointment">
      <form onSubmit={e => { e.preventDefault(); if (valid(Number(value))) start(Number(value)) }}>
        <p>Opening another case replaces your progress on {caseNumber(game.seed)}, including your photos and board.</p>
        <p className="tip">Choose a case number for a variation of the same mystery. Use 1 for the original case.</p>
        <div className="dial">
          <input className="case-code" aria-label="Case number" inputMode="numeric" value={value} maxLength={6}
            onChange={e => input(e.target.value.replace(/\D/g, ''))} />
          <button type="button" className="action" onClick={() => input(String(randomCase()))}><Shuffle />Random</button>
        </div>
        <div className="actions">
          <button type="button" className="action" onClick={close}>Cancel</button>
          <button type="submit" className="action primary" disabled={!valid(Number(value))}>Replace &amp; start</button>
        </div>
      </form>
    </Frame>
  )
}
