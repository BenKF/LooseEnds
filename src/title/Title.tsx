import { useLayoutEffect, useRef } from 'react'
import { FolderOpen, BookOpen, Settings, Play, ChevronRight, Volume2, VolumeX, Maximize, Minimize, MapPin } from 'lucide-react'
import { skyline } from './city.ts'
import { Logo } from './Logo.tsx'
import './title.css'

type Props = {
  resume: boolean
  motion: boolean
  sound: boolean
  fullscreen: boolean
  onStart: () => void
  onContinue: () => void
  onHelp: () => void
  onSettings: () => void
  onSound: () => void
  onFullscreen: () => void
}

const icon = { strokeWidth: 2.3, 'aria-hidden': true } as const

export function Title(p: Props) {
  const city = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (city.current) return skyline(city.current, p.motion)
  }, [p.motion])

  const Sound = p.sound ? Volume2 : VolumeX
  const Fullscreen = p.fullscreen ? Minimize : Maximize
  return (
    <main className={`title-screen${p.resume ? ' resume' : ''}`}>
      <canvas ref={city} className="night" aria-hidden="true" />
      <div className="title-shade" />
      <div className="corner-controls">
        <button type="button" className="square" aria-label={p.sound ? 'Mute sound' : 'Enable sound'} onClick={p.onSound}>
          <Sound {...icon} />
        </button>
        <button type="button" className="square" aria-label={p.fullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={p.onFullscreen}>
          <Fullscreen {...icon} />
        </button>
      </div>
      <section className="main-menu">
        <header>
          <Logo />
          <div className="sub-logo">A detective game</div>
        </header>
        <nav aria-label="Main menu">
          {p.resume && (
            <button type="button" onClick={p.onContinue}>
              <Play {...icon} />Continue<ChevronRight {...icon} />
            </button>
          )}
          <button type="button" onClick={p.onStart}>
            <FolderOpen {...icon} />New Investigation<ChevronRight {...icon} />
          </button>
          <button type="button" onClick={p.onHelp}>
            <BookOpen {...icon} />How to Play<ChevronRight {...icon} />
          </button>
          <button type="button" onClick={p.onSettings}>
            <Settings {...icon} />Settings<ChevronRight {...icon} />
          </button>
        </nav>
      </section>
      <div className="setting-line"><MapPin {...icon} /> Westbridge, 1994</div>
    </main>
  )
}
