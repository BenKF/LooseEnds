import { useId } from 'react'
import type { RefObject } from 'react'
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BriefcaseBusiness, Building2, Camera, Check, ChevronRight,
  ClipboardList, Fingerprint, Flashlight, Home, LocateFixed, Map, Martini, Menu, Network, NotebookPen,
  ScanSearch, Search, Shield, Train,
} from 'lucide-react'
import { ids, places } from '../case.ts'
import type { Tool } from '../case.ts'
import { targets } from '../spots.ts'
import type { Player } from '../world/view.ts'
import { useDesk } from './desk.ts'
import { Frame } from './Frame.tsx'
import './hud.css'

export const tools = {
  inspect: ['Inspect', Search], print: ['Print kit', Fingerprint], uv: ['UV light', Flashlight], camera: ['Camera', Camera],
} as const
export const toolIds = Object.keys(tools) as Tool[]

const shortcuts = [
  ['map', 'Map', 'M', Map],
  ['book', 'Casebook', 'N', NotebookPen],
  ['board', 'Board', 'B', Network],
  ['report', 'Report', 'R', ClipboardList],
] as const

const arrows = [
  ['KeyW', 'Forward', ArrowUp],
  ['KeyA', 'Left', ArrowLeft],
  ['KeyS', 'Backward', ArrowDown],
  ['KeyD', 'Right', ArrowRight],
] as const

export function Hud({ player, focus }: { player: RefObject<Player | null>; focus: string | null }) {
  const { game, open, equip, tool } = useDesk()
  const [name, room] = places[game.place]
  const label = focus && targets[game.place][focus]

  return (
    <div className="hud">
      <div className="hud-top">
        <button type="button" className="where" aria-label={`Location: ${name} ${room}`} onClick={() => open('map')}>
          <div><small>{name}</small><strong>{room}</strong></div>
        </button>
        <nav aria-label="Investigation shortcuts">
          {shortcuts.map(([page, title, key, Icon]) => (
            <button type="button" key={page} aria-label={title} title={`${title} (${key})`} onClick={() => open(page)}>
              <Icon /><span>{title}</span><kbd>{key}</kbd>
            </button>
          ))}
          <button type="button" aria-label="Pause" title="Pause (Esc)" onClick={() => open('pause')}><Menu /></button>
        </nav>
      </div>
      <div className="hud-foot">
        <div className="gear">
          {toolIds.map((id, i) => {
            const [title, Icon] = tools[id]
            return (
              <button type="button" key={id} title={title} aria-label={title} aria-pressed={id === tool} onClick={() => equip(id)}>
                <small>{i + 1}</small><Icon /><span>{title}</span>
              </button>
            )
          })}
        </div>
        <div className="assist">
          <button type="button" className="reset-view" aria-label="Reset view" title="Reset view"
            onClick={() => player.current?.reset()}><LocateFixed /></button>
          <button type="button" aria-label="Room index" title="Room index (I)" onClick={() => open('index')}>
            <ScanSearch /><span>Room index</span><kbd>I</kbd>
          </button>
        </div>
      </div>
      <div className="reticle-label">
        {tool === 'camera' || label ? (
          <><kbd>E</kbd>{tool === 'camera' ? `Photograph${label ? ` • ${label}` : ''}` : label}</>
        ) : <span>Drag to look • WASD to walk</span>}
      </div>
      <div className="walk-pad">
        {arrows.map(([code, label, Icon]) => (
          <button
            type="button" key={code} aria-label={label}
            onPointerDown={e => {
              if (e.button !== 0) return
              e.currentTarget.setPointerCapture(e.pointerId)
              player.current?.move(code, true)
            }}
            onLostPointerCapture={() => player.current?.move(code, false)}
            onPointerUp={() => player.current?.move(code, false)}
            onPointerCancel={() => player.current?.move(code, false)}
          ><Icon /></button>
        ))}
      </div>
    </div>
  )
}

export function RoomIndex() {
  const { game, inspect } = useDesk()
  return (
    <Frame icon={<ScanSearch />} title="Room index" kicker={places[game.place][1]}>
      {Object.entries(targets[game.place]).map(([id, label]) => (
        <button type="button" key={id} className="row" onClick={() => inspect(id)}>
          {game.found.includes(id) ? <Check /> : <ChevronRight />}{label}
        </button>
      ))}
    </Frame>
  )
}

const points = [[23, 26], [30, 46], [69, 18], [75, 76], [48, 62], [19, 82]]
const icons = [Home, Building2, BriefcaseBusiness, Martini, Train, Shield]

export function CityMap() {
  const { game, travel } = useDesk()
  const patternId = useId()
  return (
    <Frame icon={<Map />} title="City map" kicker="Westbridge / 1994" kind="wide">
      <div className="map-layout">
        <div className="street-map">
          <svg viewBox="0 0 400 370" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <pattern id={patternId} width="60" height="88" patternUnits="userSpaceOnUse" patternTransform="rotate(-17)">
                <rect width="60" height="88" fill="#ad9f81" />
                <path d="M0 0h60v88H0zM4 4h25v40H4zm29 0h23v40H33zM4 50h52v34H4z" fill="#dcca9f" fillRule="evenodd" />
                <path d="M7 60h19v19H7zM37 55h15v15H37zM8 6h12v14H8z" fill="#8e846c" />
              </pattern>
            </defs>
            <rect width="400" height="370" fill={`url(#${patternId})`} />
            <path d="M197 -22C274 71 145 97 194 128S333 94 373 208L445 243" fill="none" stroke="#578895" strokeWidth="29" />
            <path d="M-10 13l110 115 142 34 189 211M326 -20L263 96 131 214 82 391M5 146l181 236M-20 278l446 -44"
              stroke="#f7e8be" fill="none" strokeWidth="7" />
            <path d="M-8 302L213 198 406 182" stroke="#4a4f49" strokeWidth="4" strokeDasharray="8 3" fill="none" />
          </svg>
          {ids.map((id, i) => (
            <button
              type="button" className={game.place === id ? 'here' : ''} key={id} onClick={() => travel(id)}
              title={`${places[id][0]} / ${places[id][1]}`} aria-label={`Travel to ${places[id][1]}`}
              style={{ left: `${points[i][0]}%`, top: `${points[i][1]}%` }}
            >{i + 1}</button>
          ))}
        </div>
        <div>
          {ids.map((id, i) => {
            const Icon = icons[i]
            const [name, room, description] = places[id]
            const here = game.place === id
            return (
              <button type="button" key={id} className={`row ${here ? 'chosen' : ''}`} onClick={() => travel(id)}>
                <Icon />
                <span><strong>{i + 1}. {name}</strong><small>{room}{here ? ' • HERE' : ''}</small><small>{description}</small></span>
              </button>
            )
          })}
        </div>
      </div>
    </Frame>
  )
}
