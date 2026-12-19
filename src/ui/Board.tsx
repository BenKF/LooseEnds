import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Check, Link2, Network, Plus, StickyNote, X, ZoomIn, ZoomOut } from 'lucide-react'
import type { Link, Pin } from '../game.ts'
import {
  boardWidth as W, boardHeight as H, cardWidth as CW, cardHeight as CH, nextPin, useDesk,
} from './desk.ts'
import { Frame } from './Frame.tsx'

const clamp = (v: number, limit: number) => Math.min(limit, Math.max(0, v))
const capacity = 56

type Drag = {
  startX: number
  startY: number
  x: number
  y: number
  zoom: number
  pin?: Pin
  pointerId: number
  moved: boolean
}
type Editor = { kind: 'new' } | { kind: 'note'; id: string } | { kind: 'edge'; edge: Link }

function sameEdge(edge: Link, a: string, b: string) {
  return (edge.a === a && edge.b === b) || (edge.a === b && edge.b === a)
}

function movedPin(drag: Drag, p: Pin, dx: number, dy: number): Pin {
  return {
    ...p,
    x: clamp(drag.x + dx / drag.zoom, W - CW),
    y: clamp(drag.y + dy / drag.zoom, H - CH),
  }
}

function revealOffset(start: number, size: number, zoom: number, offset: number, viewport: number) {
  const low = start * zoom - 26
  const high = (start + size) * zoom + 26
  if (low < offset) return Math.max(0, low)
  if (high > offset + viewport) return Math.max(0, high - viewport)
  return offset
}

export function Board() {
  const { game, entries, change, pin, read, tip } = useDesk()
  const view = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const bringId = useRef<string | null>(null)
  const [zoom, setZoom] = useState(() => typeof window !== 'undefined' && window.innerWidth < 700 ? 0.75 : 1)
  const [preview, setPreview] = useState<Pin>()
  const [link, setLink] = useState<string | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [text, setText] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)
  const editorTitle = useId()

  const pins = game.pins.map(p => p.id === preview?.id ? preview : p)
  const byId = new Map(pins.map(p => [p.id, p]))
  const edges = game.links.flatMap(edge => {
    const start = byId.get(edge.a)
    const end = byId.get(edge.b)
    return start && end ? [{ edge, start, end, key: JSON.stringify([edge.a, edge.b].sort()) }] : []
  })

  useLayoutEffect(() => {
    const item = game.pins.find(p => p.id === bringId.current)
    const el = view.current
    if (!item || !el) return
    bringId.current = null
    el.scrollTo({
      left: revealOffset(item.x, CW, zoom, el.scrollLeft, el.clientWidth),
      top: revealOffset(item.y, CH, zoom, el.scrollTop, el.clientHeight),
    })
  }, [game.pins, zoom])

  function add(id: string) {
    if (!id || byId.has(id)) return
    if (game.pins.length >= capacity) {
      tip('Board full. Unpin an item first.')
      return
    }
    bringId.current = id
    pin(id)
  }

  function edit(next: Editor, initial = '') {
    setEditor(next)
    setText(initial)
    setConfirmRemove(false)
    setLink(null)
  }

  function activate(p: Pin) {
    if (link !== null) {
      if (!link || !byId.has(link)) {
        setLink(p.id)
      } else if (link === p.id) {
        setLink('')
      } else {
        const a = link
        const b = p.id
        change(g => {
          if (!g.pins.some(pin => pin.id === a) || !g.pins.some(pin => pin.id === b)) return g
          if (g.links.some(edge => sameEdge(edge, a, b))) return g
          return { ...g, links: [...g.links, { a, b, label: '' }] }
        })
        setLink(null)
      }
    } else if (p.note !== undefined) {
      edit({ kind: 'note', id: p.id }, p.note)
    } else {
      read(p.id)
    }
  }

  function start(e: PointerEvent<HTMLElement>, p?: Pin) {
    if (e.button !== 0 || drag.current || !view.current) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      startX: e.clientX,
      startY: e.clientY,
      x: p?.x ?? view.current.scrollLeft,
      y: p?.y ?? view.current.scrollTop,
      zoom,
      pin: p,
      pointerId: e.pointerId,
      moved: false,
    }
  }

  function move(e: PointerEvent) {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId || !view.current) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    d.moved = true
    if (d.pin) {
      setPreview(movedPin(d, d.pin, dx, dy))
    } else {
      view.current.scrollTo(d.x - dx, d.y - dy)
    }
  }

  function end(e: PointerEvent) {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    drag.current = null
    setPreview(undefined)
    if (e.type !== 'pointerup') return

    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    const moved = d.moved || Math.hypot(dx, dy) >= 5
    if (d.pin) {
      if (moved) {
        const position = movedPin(d, d.pin, dx, dy)
        change(g => ({
          ...g,
          pins: g.pins.map(p => p.id === position.id ? { ...p, x: position.x, y: position.y } : p),
        }))
      } else {
        activate(d.pin)
      }
    } else if (moved) {
      view.current?.scrollTo(d.x - dx, d.y - dy)
    }
  }

  function save() {
    if (!editor) return
    const value = text.trim()
    if (!value && editor.kind !== 'edge') {
      tip('Enter a note first.')
      return
    }
    if (editor.kind === 'edge') {
      const { a, b } = editor.edge
      change(g => ({ ...g, links: g.links.map(edge => sameEdge(edge, a, b) ? { ...edge, label: value } : edge) }))
    } else if (editor.kind === 'new') {
      if (game.pins.length >= capacity) {
        tip('Board full. Unpin an item first.')
        return
      }
      const id = 'note-' + Date.now()
      bringId.current = id
      change(g => g.pins.length >= capacity ? g : { ...g, pins: [...g.pins, nextPin(g, id, value)] })
    } else {
      const { id } = editor
      change(g => ({ ...g, pins: g.pins.map(p => p.id === id ? { ...p, note: value } : p) }))
    }
    setEditor(null)
  }

  function remove() {
    if (!editor || editor.kind === 'new') return
    if (editor.kind === 'edge') {
      const { a, b } = editor.edge
      change(g => ({ ...g, links: g.links.filter(edge => !sameEdge(edge, a, b)) }))
    } else if (!confirmRemove) {
      setConfirmRemove(true)
      return
    } else {
      pin(editor.id)
    }
    setEditor(null)
    setLink(null)
  }

  return (
    <Frame
      title="Evidence board" icon={<Network />} kind="board-sheet"
      actions={(
        <>
          <button type="button" className="square" aria-label="Zoom out" disabled={zoom <= 0.35 || !!editor}
            onClick={() => setZoom(z => Math.max(0.35, z - 0.15))}><ZoomOut /></button>
          <button type="button" className="square" aria-label="Zoom in" disabled={zoom >= 1.6 || !!editor}
            onClick={() => setZoom(z => Math.min(1.6, z + 0.15))}><ZoomIn /></button>
        </>
      )}
    >
      <div className="board-tools" inert={!!editor}>
        <label>
          <Plus />
          <select aria-label="Pin evidence" value="" onChange={e => add(e.target.value)}>
            <option value="">Pin evidence</option>
            {game.found.filter(id => entries[id] && !byId.has(id)).map(id => (
              <option key={id} value={id}>{entries[id].title}</option>
            ))}
          </select>
        </label>
        <button type="button" className="action compact" onClick={() => edit({ kind: 'new' })}><StickyNote />Note</button>
        <button
          type="button" className={`action compact ${link !== null ? 'primary' : ''}`} aria-pressed={link !== null}
          onClick={() => setLink(link === null ? '' : null)}
        ><Link2 />{link === null ? 'Connect' : 'Cancel'}</button>
        <small aria-live="polite">
          {link === null ? 'Drag to move • Click to read or label' : link ? 'Pick a second card' : 'Pick a first card'}
        </small>
      </div>
      <div
        className="board-view" ref={view} tabIndex={0} aria-label="Evidence board canvas" inert={!!editor}
        onPointerDown={e => start(e)} onPointerMove={move} onPointerUp={end}
        onPointerCancel={end} onLostPointerCapture={end}
      >
        <div style={{ width: W * zoom, height: H * zoom, position: 'relative', overflow: 'hidden' }}>
          <div className="cork" style={{ width: W, height: H, transform: `scale(${zoom})` }}>
            <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              {edges.map(({ start, end, key }) => (
                <line key={key} x1={start.x + CW / 2} x2={end.x + CW / 2} y1={start.y + 8} y2={end.y + 8} />
              ))}
            </svg>
            {edges.map(({ edge, start, end, key }) => (
              <button
                type="button" className="edge-label" key={key} aria-label={edge.label || 'Label string'}
                style={{ left: (start.x + end.x) / 2 + CW / 2, top: (start.y + end.y) / 2 + 8 }}
                onPointerDown={e => e.stopPropagation()} onClick={() => edit({ kind: 'edge', edge }, edge.label)}
              >{edge.label || '+'}</button>
            ))}
            {pins.map(p => {
              const sticky = p.note !== undefined
              const entry = entries[p.id]
              return (
                <div
                  key={p.id}
                  className={`pin-card${sticky ? ' sticky' : ''}${link === p.id ? ' is-first' : ''}${preview?.id === p.id ? ' is-dragging' : ''}`}
                  style={{ left: p.x, top: p.y, width: CW, height: CH }}
                >
                  <button
                    type="button" className="pin-face"
                    onPointerDown={e => start(e, p)} onClick={e => { if (e.detail === 0) activate(p) }}
                  >
                    {sticky ? <span className="pin-copy">{p.note}</span> : (
                      <>
                        <b>{entry?.title ?? p.id}</b>
                        {entry?.src ? <img src={entry.src} alt="" draggable="false" /> : <span className="pin-copy">{entry?.body}</span>}
                      </>
                    )}
                  </button>
                  {!sticky && (
                    <button
                      type="button" className="remove-pin" aria-label="Unpin card"
                      onPointerDown={e => e.stopPropagation()}
                      onKeyDown={e => e.stopPropagation()}
                      onClick={e => { e.stopPropagation(); pin(p.id); setLink(null) }}
                    ><X /></button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
        {!pins.length && <div className="empty-board">Pin evidence from your casebook or add a note.</div>}
      </div>
      {editor && (
        <div className="edit-veil">
          <form
            role="dialog" aria-modal="true" aria-labelledby={editorTitle}
            onSubmit={e => { e.preventDefault(); save() }}
            onKeyDown={e => {
              if (e.key !== 'Escape') return
              e.preventDefault()
              e.stopPropagation()
              setEditor(null)
            }}
          >
            <h3 id={editorTitle}>{editor.kind === 'edge' ? 'String label' : 'Detective note'}</h3>
            <textarea
              aria-label="Board text" maxLength={editor.kind === 'edge' ? 35 : 420} autoFocus value={text}
              onChange={e => { setText(e.target.value); setConfirmRemove(false) }}
            />
            <div className="actions">
              <button type="button" className="action" onClick={() => setEditor(null)}>Cancel</button>
              {editor.kind !== 'new' && (
                <button type="button" className="action" onClick={remove}>{confirmRemove ? 'Confirm removal' : 'Remove'}</button>
              )}
              <button type="submit" className="action primary"><Check />Save</button>
            </div>
          </form>
        </div>
      )}
    </Frame>
  )
}
