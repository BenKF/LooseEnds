import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cue, sound, unlock } from './audio.ts'
import { makeCase, places, suspects } from './case.ts'
import type { Place, Tool } from './case.ts'
import { fresh } from './game.ts'
import type { Game } from './game.ts'
import { loadGame, loadOptions, optionsKey, requestedSeed, slot, store } from './save.ts'
import type { Options } from './save.ts'
import { targets } from './spots.ts'
import { Title } from './title/Title.tsx'
import { Board } from './ui/Board.tsx'
import { Casebook } from './ui/Casebook.tsx'
import { Desk, nextPin } from './ui/desk.ts'
import type { Exhibit, Layer, Page, Session } from './ui/desk.ts'
import { Drawer, Lockers, Terminal } from './ui/Devices.tsx'
import { Dust, Lab, Ticket, Watch } from './ui/Forensics.tsx'
import { FileView } from './ui/Frame.tsx'
import { CityMap, Hud, RoomIndex, toolIds } from './ui/Hud.tsx'
import { Interview } from './ui/Interview.tsx'
import { Help, NewCase, Pause, SettingsPanel } from './ui/Menus.tsx'
import { Report } from './ui/Report.tsx'
import { Surveillance } from './ui/Surveillance.tsx'
import type { Player } from './world/view.ts'

const Room = lazy(() => import('./world/Room.tsx'))
const shortcuts: Partial<Record<string, Page>> = {
  KeyM: 'map', KeyN: 'book', KeyB: 'board', KeyR: 'report', KeyI: 'index', KeyH: 'help',
}

export function App() {
  const [initial] = useState(loadGame)
  const [game, change] = useState<Game>(() => initial ?? fresh(1))
  const [hasSave, saved] = useState(!!initial)
  const [warn, warning] = useState(false)
  const [playing, play] = useState(false)
  const [stack, setStack] = useState<Layer[]>([])
  const [tool, equip] = useState<Tool>('inspect')
  const [focus, look] = useState<string | null>(null)
  const [options, pref] = useState(loadOptions)
  const [full, setFull] = useState(() => !!document.fullscreenElement)
  const [message, notify] = useState('')
  const player = useRef<Player | null>(null)
  const timer = useRef<number>(0)
  const activeLayer = useRef<HTMLDivElement>(null)

  const c = useMemo(() => makeCase(game.seed), [game.seed])
  const entries = useMemo(() => {
    const all: Record<string, Exhibit> = { ...c.evidence }
    for (const photo of game.photos) all[photo.id] = { ...all[photo.id], ...photo }
    return all
  }, [c, game.photos])
  const paused = stack.length > 0

  useEffect(() => {
    if (playing) warning(!store(slot, game))
  }, [game, playing])

  useEffect(() => {
    store(optionsKey, options)
  }, [options])

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    const fs = () => setFull(!!document.fullscreenElement)
    const volume = () => sound(options.sound && !document.hidden)
    const enable = () => { if (options.sound) unlock() }
    document.addEventListener('fullscreenchange', fs)
    document.addEventListener('visibilitychange', volume)
    document.addEventListener('pointerdown', enable)
    document.addEventListener('keydown', enable)
    volume()
    return () => {
      document.removeEventListener('fullscreenchange', fs)
      document.removeEventListener('visibilitychange', volume)
      document.removeEventListener('pointerdown', enable)
      document.removeEventListener('keydown', enable)
    }
  }, [options.sound])

  useLayoutEffect(() => {
    const top = activeLayer.current
    if (top && !top.contains(document.activeElement)) top.focus({ preventScroll: true })
  }, [stack])

  function tip(text: string) {
    clearTimeout(timer.current)
    notify(text)
    timer.current = window.setTimeout(() => notify(''), 2600)
  }

  function setOptions(next: Options) {
    if (next.sound && !options.sound) {
      unlock()
      sound(true)
      cue('evidence')
    }
    pref(next)
  }

  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      tip('Fullscreen isn’t available here. Try opening in a new tab.')
    }
  }

  const open = useCallback((page: Page, id?: string) => {
    cue()
    setStack(s => [...s, { page, id }])
  }, [])

  const close = useCallback(() => {
    setStack(s => s.slice(0, -1))
  }, [])

  function clear() {
    setStack([])
  }

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey || e.repeat) return
      if (e.code === 'Escape') {
        if (paused) close()
        else if (playing) open('pause')
        return
      }
      if (!playing || paused) return
      const page = shortcuts[e.code]
      if (page) open(page)
      const tool = toolIds[Number(e.key) - 1]
      if (tool) equip(tool)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [close, open, playing, paused])

  function start(seed: number) {
    change(fresh(seed))
    saved(true)
    play(true)
    equip('inspect')
    look(null)
    setStack([{ page: 'brief' }])
    cue('travel')
    if (requestedSeed()) {
      const url = new URL(location.href)
      url.searchParams.delete('case')
      history.replaceState(history.state, '', url)
    }
  }

  function resume() {
    play(true)
    if (game.submitted) open('report')
  }

  function returnTitle() {
    clear()
    play(false)
    look(null)
    equip('inspect')
  }

  function travel(place: Place) {
    if (game.place === place) player.current?.reset()
    change(g => ({ ...g, place }))
    look(null)
    equip('inspect')
    cue('travel')
    clear()
  }

  function collect(id: string) {
    if (!Object.hasOwn(entries, id) || game.found.includes(id)) return
    cue('evidence')
    change(g => g.found.includes(id) ? g : { ...g, found: [...g.found, id] })
  }

  function read(id: string) {
    if (!Object.hasOwn(entries, id)) return
    collect(id)
    open('file', id)
  }

  function pin(id: string) {
    const remove = game.pins.some(p => p.id === id)
    if (!remove && game.pins.length >= 56) {
      tip('Board full. Unpin an item first.')
      return
    }
    if (!remove && !game.found.includes(id)) return
    change(g => {
      if (remove) {
        return { ...g, pins: g.pins.filter(p => p.id !== id), links: g.links.filter(link => link.a !== id && link.b !== id) }
      }
      if (g.pins.length >= 56 || g.pins.some(p => p.id === id) || !g.found.includes(id)) return g
      return { ...g, pins: [...g.pins, nextPin(g, id)] }
    })
    tip(remove ? 'Removed from board' : 'Pinned to board')
  }

  async function share() {
    const url = new URL(location.href)
    url.search = ''
    url.hash = ''
    url.searchParams.set('case', String(game.seed))
    try {
      await navigator.clipboard.writeText(url.href)
      tip('Case link copied • no spoilers')
    } catch {
      window.prompt('Copy your case link', url.href)
    }
  }

  function inspect(id: string) {
    if (id === 'door') return open('map')
    if (id === 'copy') return read('autopsy')
    if (id === 'letter' || id === 'grievance') return open('drawer', id)
    if (id === 'porter' || id === 'barman' || suspects.some(p => p === id)) return open('interview', id)
    if (id === 'home' || id === 'work' || id === 'records' || id === 'lockers' || id === 'lab' || id === 'cctv') return open(id)
    if (!game.found.includes(id)) {
      if (id === 'glass') return open('dust', id)
      if (id === 'ticket' || id === 'watch') return open(id)
    }
    read(id)
  }

  function onSnap(src: string, target: string | null) {
    const watch = target === 'watch'
    if (!watch && game.photos.filter(photo => photo.id.startsWith('photo-')).length >= 14) {
      tip('Camera full. Delete a photo from the casebook.')
      return
    }

    const id = watch ? 'watch' : `photo-${Date.now()}`
    const [name, room] = places[game.place]
    const title = target ? targets[game.place][target] ?? room : room
    const photo = {
      id,
      src,
      ...(watch ? c.evidence.watch : { title, source: `Field photo / ${name}`, body: `Photograph taken in ${room}.` }),
    }
    change(g => ({
      ...g,
      photos: [...g.photos.filter(p => p.id !== id), photo],
      found: g.found.includes(id) ? g.found : [...g.found, id],
    }))
    cue('evidence')
    open('file', id)
    equip('inspect')
  }

  const session: Session = {
    game, c, entries, tool, equip, change, open, close, clear, travel, inspect, collect, read, pin, tip,
    stamp: () => cue('stamp'), returnTitle, share,
  }

  function render({ page, id = '' }: Layer) {
    switch (page) {
      case 'help': return <Help />
      case 'settings': return <SettingsPanel options={options} set={setOptions} full={full} toggle={fullscreen} />
      case 'new': return <NewCase start={start} />
      case 'pause': return <Pause />
      case 'brief': return <FileView id="brief" brief />
      case 'file': return <FileView id={id} />
      case 'book': return <Casebook />
      case 'board': return <Board />
      case 'map': return <CityMap />
      case 'index': return <RoomIndex />
      case 'report': return <Report />
      case 'drawer': return <Drawer id={id} />
      case 'cctv': return <Surveillance />
      case 'lockers': return <Lockers />
      case 'lab': return <Lab />
      case 'interview': return <Interview id={id} />
      case 'home':
      case 'work':
      case 'records': return <Terminal mode={page} />
      case 'dust': return <Dust id={id} />
      case 'watch': return <Watch />
      case 'ticket': return <Ticket />
    }
  }

  return (
    <Desk.Provider value={session}>
      <div inert={paused}>
        {playing ? (
          <main>
            <Suspense fallback={<div className="loading">Loading scene…</div>}>
              <Room player={player} place={game.place} paused={paused} tool={tool}
                markers={options.markers} sensitivity={options.sensitivity} onUse={inspect} onFocus={look} onSnap={onSnap} />
            </Suspense>
            {!paused && <Hud player={player} focus={focus} />}
          </main>
        ) : (
          <Title
            resume={hasSave} sound={options.sound} motion={options.motion} fullscreen={full}
            onStart={() => hasSave ? open('new') : start(requestedSeed() ?? 1)}
            onContinue={resume} onHelp={() => open('help')} onSettings={() => open('settings')}
            onSound={() => setOptions({ ...options, sound: !options.sound })} onFullscreen={fullscreen}
          />
        )}
      </div>
      {stack.map((layer, i) => {
        const covered = i !== stack.length - 1
        return (
          <div
            key={`${i}:${layer.page}:${layer.id ?? ''}`} ref={covered ? undefined : activeLayer}
            className="veil" tabIndex={-1} role="dialog" aria-label={layer.page} aria-modal={!covered}
            hidden={covered} inert={covered} onClick={e => { if (e.target === e.currentTarget) close() }}
          >{render(layer)}</div>
        )
      })}
      {message && <div className="popup" role="status">{message}</div>}
      {warn && <div className="save-warning" role="alert">Storage full or blocked. Progress only lasts for this session.</div>}
    </Desk.Provider>
  )
}
