import { useState } from 'react'
import { Archive, Check, ChevronRight, Fingerprint, FolderOpen, LockKeyhole, Mail, Monitor, Search } from 'lucide-react'
import { suspects } from '../case.ts'
import { useDesk } from './desk.ts'
import { Frame, PinButton } from './Frame.tsx'

type Mode = 'home' | 'work' | 'records'

const mail = { home: ['social', 'meet', 'flyer'], work: ['archive', 'meet', 'draft', 'coffee'] }
const subjects: Record<Mode, string> = {
  records: 'WPD / Civil files',
  home: 'Bennett / Home',
  work: 'Bennett / Office',
}

export function Terminal({ mode }: { mode: Mode }) {
  return <TerminalScreen key={mode} mode={mode} />
}

function TerminalScreen({ mode }: { mode: Mode }) {
  const { game, entries, collect } = useDesk()
  const [term, search] = useState('')
  const [item, pick] = useState('')
  const records = mode === 'records'
  const files = records ? suspects.map(p => `record-${p}`) : mail[mode]
  const query = term.trim().toLowerCase()
  const results = files.filter(id => {
    const entry = entries[id]
    return entry && [entry.body, entry.source, entry.title].join(' ').toLowerCase().includes(query)
  })
  const current = results.includes(item) ? entries[item] : null
  const prompt = records ? 'Search C-number or surname' : 'Search mail'

  return (
    <Frame title={records ? 'Records terminal' : 'Electronic mail'} icon={<Monitor />} kicker="WB Systems / 3.1" kind="terminal">
      <section className="crt">
        <div className="crt-bar">{subjects[mode]} <span>14 OCT 94</span></div>
        <label className="search">
          <Search />
          <input type="search" aria-label={prompt} placeholder={prompt} value={term}
            onChange={e => { search(e.target.value); pick('') }} />
        </label>
        {results.map(id => (
          <button type="button" key={id} className={`row ${item === id ? 'selected' : ''}`} aria-pressed={item === id}
            onClick={() => { pick(id); collect(id) }}>
            {game.found.includes(id) ? <Check /> : records ? <FolderOpen /> : <Mail />}
            <span>{!records && <small>{entries[id].source}</small>}{id === 'draft' ? '[DRAFT] Tonight’s visitor' : entries[id].title}</span>
            <ChevronRight />
          </button>
        ))}
        {!results.length && <p>No matching record.</p>}
        {current && <article key={item}><h3>{current.title}</h3><p>{current.body}</p></article>}
        <div className="prompt">{current ? 'Saved to casebook' : 'Select a record'} _</div>
      </section>
      {current && <div className="actions"><PinButton id={item} /></div>}
    </Frame>
  )
}

export function Drawer({ id }: { id: string }) {
  const { read, entries, game } = useDesk()
  const cabinet = id === 'grievance'
  const files = cabinet ? ['lease', 'grievance', 'ledger'] : ['bill', 'letter', 'card']
  return (
    <Frame title={cabinet ? 'Filing cabinet' : 'Desk drawer'} icon={<Archive />}>
      <div className="folder-list">
        {files.map(file => (
          <button type="button" key={file} onClick={() => read(file)}>
            <FolderOpen /><span>{entries[file].title}<small>{entries[file].source}</small></span>
            {game.found.includes(file) ? <Check /> : <ChevronRight />}
          </button>
        ))}
      </div>
    </Frame>
  )
}

export function Lockers() {
  const { game, c, read, open } = useDesk()
  const [code, type] = useState('')
  const [error, setError] = useState(false)
  const [opened, reveal] = useState(false)
  const hasWeapon = game.found.includes('weapon')
  const hasLift = game.found.includes('lift')
  const unlocked = opened || hasWeapon || game.found.includes('coat')

  return (
    <Frame title="Parcel lockers" kicker="Westbridge Central • Key desk" icon={<LockKeyhole />}>
      {!unlocked ? (
        <form onSubmit={e => {
          e.preventDefault()
          if (code === c.box) reveal(true)
          else setError(true)
        }}>
          <p className="tip">Which three-digit box number should the clerk open?</p>
          <div className="dial">
            <input inputMode="numeric" aria-label="Box number" maxLength={3} autoFocus placeholder="000" value={code}
              onChange={e => { type(e.target.value.replace(/\D/g, '')); setError(false) }} />
            <button type="submit" disabled={code.length !== 3} className="action primary">Open box</button>
          </div>
          {error && <p className="tip" role="status">Nothing tied to the case. Check the rental log or the parcel ticket.</p>}
          <div className="actions">
            {['ticket', 'rentals'].filter(id => game.found.includes(id)).map(id => (
              <button key={id} type="button" className="action compact" onClick={() => read(id)}>Read {c.evidence[id].title}</button>
            ))}
          </div>
        </form>
      ) : (
        <>
          <h3>Box {c.box} / Contents</h3>
          <p className="tip">A damp coat and a parcel wrapped in newsprint.</p>
          <div className="folder-list">
            <button type="button" onClick={() => read('coat')}><Archive />{c.evidence.coat.title}<ChevronRight /></button>
            <button type="button" onClick={() => read('weapon')}>
              <Archive />{hasWeapon ? c.evidence.weapon.title : 'Wrapped parcel'}<ChevronRight />
            </button>
          </div>
          {!hasWeapon && <p className="tip" id="parcel-dust-hint">Examine the parcel before dusting it.</p>}
          <div className="actions">
            <button type="button" className="action primary" disabled={!hasWeapon}
              aria-describedby={hasWeapon ? undefined : 'parcel-dust-hint'}
              onClick={() => hasLift ? read('lift') : open('dust', 'lift')}>
              <Fingerprint />{hasLift ? 'View lift B' : 'Dust weapon'}
            </button>
          </div>
        </>
      )}
    </Frame>
  )
}
