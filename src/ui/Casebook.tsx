import { useMemo, useState } from 'react'
import { ArrowRight, Camera, MapPin, Network, NotebookPen, Search, Trash2 } from 'lucide-react'
import { people, places, suspects } from '../case.ts'
import { useDesk } from './desk.ts'
import { Frame, PinButton, Receipt } from './Frame.tsx'
import { Portrait } from './Interview.tsx'

const tabs = ['Evidence', 'Timeline', 'People', 'Photos'] as const

function Dossiers() {
  const { game, entries, travel, read } = useDesk()
  return (
    <div className="people-grid">
      {suspects.map(person => {
        const [name, role, place] = people[person]
        const known = game.found.filter(id => id.endsWith(`-${person}`) && entries[id])
        return (
          <article key={person}>
            <div className="person-line"><Portrait id={person} /><div><h3>{name}</h3><small>{role}</small></div></div>
            <button type="button" className="action" onClick={() => travel(place)}>
              <MapPin />{places[place][0]}<ArrowRight />
            </button>
            {known.map(id => (
              <button type="button" key={id} className="row" onClick={() => read(id)}>{entries[id].title}</button>
            ))}
          </article>
        )
      })}
    </div>
  )
}

export function Casebook() {
  const { game, entries, change, open } = useDesk()
  const [tab, setTab] = useState<(typeof tabs)[number]>('Evidence')
  const [term, search] = useState('')
  const [active, select] = useState(game.found.at(-1))
  const [deleting, setDeleting] = useState<string>()

  const list = useMemo(() => {
    const query = term.trim().toLowerCase()
    const matching = [...game.found].reverse().filter(id => {
      const entry = entries[id]
      return entry && [entry.title, entry.body, entry.source, entry.time].join(' ').toLowerCase().includes(query)
    })
    if (tab === 'Timeline') {
      return matching.filter(id => entries[id].time)
        .sort((a, b) => (entries[a].time ?? '').localeCompare(entries[b].time ?? ''))
    }
    return tab === 'Photos' ? matching.filter(id => entries[id].src) : matching
  }, [tab, term, game.found, entries])

  const id = active && list.includes(active) ? active : list[0]
  const canDelete = id?.startsWith('photo-') && entries[id].src && game.photos.some(photo => photo.id === id)

  function removePhoto(photoId: string) {
    if (!canDelete || photoId !== id) return
    if (deleting !== photoId) {
      setDeleting(photoId)
      return
    }
    change(g => {
      if (!g.photos.some(photo => photo.id === photoId)) return g
      const { means, reason, opportunity } = g.report
      const cited = [means, reason, opportunity].includes(photoId)
      return {
        ...g,
        found: g.found.filter(item => item !== photoId),
        photos: g.photos.filter(photo => photo.id !== photoId),
        pins: g.pins.filter(pin => pin.id !== photoId),
        links: g.links.filter(edge => edge.a !== photoId && edge.b !== photoId),
        submitted: cited ? false : g.submitted,
        review: cited ? undefined : g.review,
        report: {
          ...g.report,
          means: means === photoId ? '' : means,
          reason: reason === photoId ? '' : reason,
          opportunity: opportunity === photoId ? '' : opportunity,
        },
      }
    })
    setDeleting(undefined)
  }

  return (
    <Frame
      title="Casebook"
      icon={<NotebookPen />}
      kind="wide"
      actions={<button type="button" className="action compact" onClick={() => open('board')}><Network />Board</button>}
    >
      <div className="tabs">
        {tabs.map(name => (
          <button
            type="button" key={name} className={name === tab ? 'chosen' : ''} aria-pressed={name === tab}
            onClick={() => { setTab(name); search(''); setDeleting(undefined) }}
          >{name}</button>
        ))}
      </div>
      {tab === 'People' ? <Dossiers /> : (
        <div className="book-page">
          <div>
            <label className="search">
              <Search />
              <input
                type="search" aria-label="Search files" placeholder="Search files" value={term}
                onChange={e => { search(e.target.value); setDeleting(undefined) }}
              />
            </label>
            <div className="book-list">
              {list.map(item => (
                <button
                  type="button" key={item} className={`row ${item === id ? 'chosen' : ''}`} aria-pressed={item === id}
                  onClick={() => { select(item); setDeleting(undefined) }}
                >
                  {tab === 'Timeline' && <time>{entries[item].time}</time>}
                  <span>{entries[item].src && <Camera />} {entries[item].title}<small>{entries[item].source}</small></span>
                </button>
              ))}
            </div>
          </div>
          {id ? (
            <div>
              <Receipt id={id} />
              <div className="actions">
                <PinButton id={id} />
                {canDelete && (
                  <button type="button" className="action" onClick={() => removePhoto(id)}>
                    <Trash2 />{deleting === id ? 'Confirm deletion' : 'Delete photo'}
                  </button>
                )}
              </div>
            </div>
          ) : <p className="tip">{tab === 'Photos' ? 'Equip the camera and click to take a photograph.' : 'No files found.'}</p>}
        </div>
      )}
    </Frame>
  )
}
