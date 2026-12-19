import { useState } from 'react'
import { Check, FolderOpen, MessagesSquare } from 'lucide-react'
import { motiveLead, people, suspects } from '../case.ts'
import { useDesk } from './desk.ts'
import { Frame, PinButton } from './Frame.tsx'

const outfits: Record<string, readonly [string, string, string]> = {
  martin: ['#b27650', '#382329', '#4f586a'],
  vera: ['#ecad84', '#382330', '#ad3430'],
  nell: ['#edbc90', '#ac4328', '#3d7863'],
  leon: ['#b17552', '#4d2d1d', '#285874'],
  barman: ['#975437', '#221928', '#dad09a'],
  porter: ['#cd946b', '#483031', '#433749'],
}

export function Portrait({ id }: { id: string }) {
  const outfit = outfits[id]
  if (!outfit) return null
  const [skin, hair, coat] = outfit
  const long = id === 'vera' || id === 'nell'
  const hat = id === 'leon' || id === 'porter'

  return (
    <svg viewBox="0 0 32 36" className="portrait" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#42576a" d="M0 0h32v36H0z" />
      <path fill="#2a3a4a" d="M0 18L32 3v33H0z" />
      {long && <path fill={hair} d="M4 9h24v21H4z" />}
      <path fill={coat} d="M2 36v-6h4v-2h6v-2h8v2h6v2h4v6z" />
      <path fill="#eee0b6" d="M10 27h12l-6 9z" />
      <path fill={skin} d="M12 22h8v5h-8zM7 8h18v14h-3v3H10v-3H7v-3H5v-5h2z" />
      <path fill="#412733" opacity=".24" d="M21 10h4v12h-3v3h-3v-3h2zM12 25h8v1h-8zM14 16h2v3h-3v-1h1z" />
      <path fill={hair} d="M6 16V8h2V5h4V3h10v2h3v2h2v10h-3v-5h-4v-2h-8v2H8v4zM9 13h4v1H9zM17 13h4v1h-4z" />
      <path fill="#211926" d="M10 15h2v2h-2zM18 15h2v2h-2zM13 21h5v1h-5z" />
      {(id === 'martin' || id === 'porter') && <path fill={hair} d="M11 19h9v2h-9z" />}
      {(id === 'nell' || id === 'martin' || id === 'barman') && (
        <path fill="none" stroke="#362835" d="M8 14h6v4H8zM16 14h6v4h-6zM14 15h2" />
      )}
      {hat && (
        <>
          <path fill={coat} d="M7 9V5h2V3h14v2h3v4zM4 9h22v2H4z" />
          <path fill="#ffc067" d="M13 5h4v3h-4z" />
        </>
      )}
    </svg>
  )
}

const witnesses = {
  porter: {
    name: 'Ed Finch',
    role: 'Night porter',
    question: 'Who went up to 3B?',
    evidence: ['entry', 'coat', 'tags', 'exit'],
    comment: 'Yes, that’s the coat. Couldn’t see a face. The security tape has a better angle.',
  },
  barman: {
    name: 'Kit Moss',
    role: 'Bartender',
    question: 'Did anything stand out tonight?',
    evidence: ['entry', 'coat', 'tags'],
    comment: 'Our tags. One per guest, no swaps. I wrote their names in the cloakroom book.',
  },
}

const entryTrail = ['entry', 'tags']
const coatTrail = ['exit', 'porter', 'coat', 'tags']

export function Interview({ id }: { id: string }) {
  return <Conversation key={id} id={id} />
}

function Conversation({ id }: { id: string }) {
  const { game, entries, collect, c } = useDesk()
  const [last, say] = useState('')
  const [extra, tell] = useState('')
  const [selection, show] = useState('')
  const suspect = suspects.find(p => p === id)
  const witness = id === 'porter' ? witnesses.porter : witnesses.barman
  const [name, role] = suspect ? people[suspect] : [witness.name, witness.role]
  const has = (key: string) => game.found.includes(key)
  const options = game.found.filter(key => key !== 'brief' && entries[key])
  const shown = options.includes(selection) ? selection : ''

  function ask(key: string) {
    say(key)
    tell('')
    collect(key)
  }

  function comment(text: string) {
    say('')
    tell(text)
  }

  function present() {
    if (!shown) return
    if (!suspect) {
      comment(witness.evidence.includes(shown) ? witness.comment : 'Sorry, detective. I can’t place that.')
      return
    }

    const subject = motiveLead[suspect]
    if (shown === subject || shown === `record-${suspect}` || (shown === 'draft' && suspect === c.killer)) {
      ask(`reply-${suspect}`)
      return
    }

    const proof = shown === 'match' || (shown === 'till' && has('watch'))
      || [entryTrail, coatTrail].some(trail => trail.includes(shown) && trail.every(has))
    if (proof) {
      if (has(`alibi-${suspect}`)) ask(`challenge-${suspect}`)
      else comment('You’re asking me to explain this, but you haven’t asked where I was.')
    } else if (suspect === 'vera' && ['glass', 'visitor', 'early'].includes(shown)) {
      ask('relation-vera')
    } else if (['entry', 'tags', 'coat'].includes(shown)) {
      comment('A number on a tag won’t get you far. You need the name from the door book and the picture of the visitor.')
    } else if (shown === 'till') {
      comment('When exactly did it happen? Compare the receipts with Arthur’s watch.')
    } else {
      comment('I don’t know anything about that.')
    }
  }

  const questions = suspect
    ? [[`relation-${suspect}`, 'How did you know Arthur?'], [`alibi-${suspect}`, 'Where were you after nine?']]
    : [[id, witness.question]]
  const response = entries[last]?.body ?? (extra || 'What do you want to know, detective?')

  return (
    <Frame title="Interview" icon={<MessagesSquare />}>
      <div className="talk">
        <Portrait id={id} />
        <div><small className="eyebrow">{role}</small><h3>{name}</h3><p aria-live="polite">“{response}”</p></div>
      </div>
      {questions.map(([key, question]) => (
        <button type="button" key={key} className="row" onClick={() => ask(key)}>
          {has(key) ? <Check /> : <MessagesSquare />}{question}
        </button>
      ))}
      <div className="present">
        <select aria-label="Choose evidence to present" value={shown} onChange={e => show(e.target.value)}>
          <option value="">Present evidence…</option>
          {options.map(key => <option key={key} value={key}>{entries[key].title}</option>)}
        </select>
        <button type="button" className="action primary" disabled={!shown} onClick={present}><FolderOpen />Show</button>
      </div>
      {last && <div className="actions"><small>Statement filed</small><PinButton id={last} /></div>}
    </Frame>
  )
}
