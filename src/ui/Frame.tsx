import { Camera, ChevronRight, FileText, Pin, PinOff, Shield, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { caseNumber } from '../case.ts'
import { useDesk } from './desk.ts'
import './surfaces.css'

type FrameProps = {
  title: string
  kicker?: string
  icon?: ReactNode
  children: ReactNode
  kind?: string
  actions?: ReactNode
}

export function Frame({ title, kicker, icon, children, kind = '', actions }: FrameProps) {
  const { game, close } = useDesk()
  return (
    <section className={`sheet ${kind}`}>
      <header className="sheet-head">
        {icon || <FileText />}
        <div>
          <small>{kicker || caseNumber(game.seed)}</small>
          <h2>{title}</h2>
        </div>
        <div className="sheet-actions">
          {actions}
          <button type="button" className="square" aria-label="Close" onClick={close}><X /></button>
        </div>
      </header>
      <div className="sheet-body">{children}</div>
    </section>
  )
}

export function PinButton({ id }: { id: string }) {
  const { game, pin } = useDesk()
  const pinned = game.pins.some(p => p.id === id)
  return (
    <button type="button" className="action" onClick={() => pin(id)}>
      {pinned ? <PinOff /> : <Pin />}{pinned ? 'Unpin' : 'Pin to board'}
    </button>
  )
}

export function Receipt({ id }: { id: string }) {
  const { entries, game } = useDesk()
  const entry = entries[id]
  if (!entry) return null

  return (
    <article className="paper exhibit">
      <div className="letterhead">
        <Shield /><strong>Westbridge Police</strong><small>{caseNumber(game.seed)}</small>
      </div>
      <div className="folio">
        <span>{entry.source}</span>
        <span>{id === 'brief' ? 'Intake' : `Exhibit ${String(game.found.indexOf(id) + 1).padStart(2, '0')}`}</span>
      </div>
      <h2>{entry.title}</h2>
      {entry.src && <img className="snapshot" alt={entry.title} src={entry.src} />}
      <p className="typescript">{entry.body}</p>
      <div className="file-stamp">{id === 'brief' ? 'Homicide' : 'Filed'}</div>
    </article>
  )
}

export function FileView({ id, brief = false }: { id: string; brief?: boolean }) {
  const { close, entries } = useDesk()
  return (
    <Frame
      title={brief ? 'Case assigned' : 'Evidence file'}
      icon={entries[id]?.src ? <Camera /> : <FileText />}
      kind={brief ? 'intake' : 'single'}
    >
      <Receipt id={id} />
      {brief && (
        <p className="tip">
          Drag to look • WASD to move • Click a diamond to inspect. Your casebook saves evidence automatically.
        </p>
      )}
      <div className="actions">
        {!brief && <PinButton id={id} />}
        <button type="button" className="action primary" onClick={close}>
          {brief ? 'Begin search' : 'Done'}<ChevronRight />
        </button>
      </div>
    </Frame>
  )
}
