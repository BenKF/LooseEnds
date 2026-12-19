import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Camera, Cctv, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { useDesk } from './desk.ts'
import { Frame } from './Frame.tsx'

const motions = [
  { at: 16, id: 'early' },
  { at: 88, id: 'entry' },
  { at: 112, id: 'exit' },
] as const
const endOfTape = 130

const clock = (minute: number) => `${20 + Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`
const motionAt = (t: number) => motions.find(m => m.at === Math.floor(t))

function pixels(g: CanvasRenderingContext2D) {
  return (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color
    g.fillRect(Math.floor(x), Math.floor(y), w, h)
  }
}

function lobby(box: ReturnType<typeof pixels>) {
  box(0, 0, 360, 200, '#465a58')
  for (let i = 0; i < 8; i++) {
    for (let j = -1; j < 13; j++) box(j * 32 + i * 2, 110 + i * 13, 31, 12, (i + j) % 2 ? '#71807a' : '#3f5450')
  }
  box(0, 103, 360, 7, '#1d302d')
  box(82, 0, 147, 112, '#212e31')
  for (let i = 0; i < 2; i++) {
    const x = 89 + i * 70
    box(x, 4, 62, 99, '#30505a')
    for (let j = 0; j < 80; j++) box(x + (j * 43) % 59, (j * 71) % 75, 1, 4, '#99cabb55')
    box(x, 62, 62, 7, '#0d2425')
    box(x + 51 - i * 46, 56, 6, 23, '#b1b6a0')
    box(x, 72, 62, 31, '#242d31')
  }
  box(252, 40, 31, 41, '#213536')
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) box(256 + i * 9, 44 + j * 9, 6, 5, '#a2b2a5')
  }
  box(0, 52, 57, 89, '#192a2b')
  box(0, 52, 61, 7, '#98a18b')
  box(310, 68, 50, 70, '#16252c')
  box(308, 64, 52, 9, '#9eab95')
}

function visitor(g: CanvasRenderingContext2D, box: ReturnType<typeof pixels>, t: number, tag: string, motion: typeof motions[number]) {
  const yellow = motion.id !== 'early'
  const entry = motion.id === 'entry'
  const progress = t - motion.at
  const x = Math.round(entry ? 202 + progress * 9 : 176 - progress * 58)
  const coat = yellow ? '#d8ac4f' : '#af4843'

  g.save()
  g.translate(x, 122)
  box(-22, 21, 46, 6, '#1c3334')
  for (const i of [-1, 1]) box(8 * i - 6, -27, 13, 49 + i * Math.floor(Math.sin(t * 7) * 5), '#172228')
  box(-20, -73, 40, 67, coat)
  box(-24, -68, 48, 31, coat)
  box(-13, -97, 26, 26, '#201f27')
  box(-16, -93, 32, 16, '#181921')
  if (yellow) {
    box(-15, -99, 30, 7, coat)
    box(-19, -95, 38, 14, coat)
    box(-16, -82, 33, 6, coat)
  }

  if (entry) {
    const hand = 246 - x
    const sleeveTop = -56 - Math.floor(progress * 5)
    box(19, sleeveTop, hand - 19, 14, coat)
    box(hand, sleeveTop - 6, 6, 13, '#bf9673')
  } else {
    box(-43, -56, 24, 14, coat)
  }
  if (motion.id === 'exit') box(-33, -41, 43, 25, '#c2c5a9')
  if (yellow) {
    const cuff = entry ? 21 : -31
    box(cuff, -57, 17, 15, '#2b5a9b')
    g.fillStyle = '#effff5'
    g.font = 'bold 12px monospace'
    g.fillText(tag, cuff + 1, -46)
  }
  g.restore()
}

function footage(canvas: HTMLCanvasElement, t: number, tag: string) {
  const g = canvas.getContext('2d')
  if (!g) return
  const box = pixels(g)
  const minute = Math.floor(t)
  const motion = motionAt(t)

  lobby(box)
  if (motion) visitor(g, box, t, tag, motion)
  for (let i = 0; i < 900; i++) box(i * 79 % 359, (i * 31 + Math.floor(t * 25)) % 197, 2, 1, '#c0f3c925')
  for (let i = 0; i < 200; i += 3) box(0, i, 360, 1, '#0a182550')
  g.fillStyle = '#e3ffda'
  g.font = 'bold 12px monospace'
  g.fillText('CAM 01 / LOBBY', 10, 17)
  const seconds = String(Math.floor(t % 1 * 60)).padStart(2, '0')
  g.fillText(`14.10.94  ${clock(minute)}:${seconds}`, 203, 187)
  box(325, 10, 8, 8, motion ? '#ff7751' : '#a9e2aa')
}

const hidden = (node: HTMLElement) => document.hidden || !!node.closest('[hidden], [inert], [aria-hidden="true"]')

export function Surveillance() {
  const { c, read, change, tip, game } = useDesk()
  const [time, setTime] = useState(0)
  const [playing, play] = useState(false)
  const video = useRef<HTMLCanvasElement>(null)
  const current = motionAt(time)
  const tag = c.tags[c.culpritIndex]

  useLayoutEffect(() => {
    if (video.current) footage(video.current, time, tag)
  }, [time, tag])

  useEffect(() => {
    const canvas = video.current
    if (!canvas) return

    const stopIfHidden = () => {
      if (hidden(canvas)) play(false)
    }
    const observer = new MutationObserver(stopIfHidden)
    for (let node = canvas.parentElement; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ['hidden', 'inert', 'aria-hidden'] })
    }
    document.addEventListener('visibilitychange', stopIfHidden)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', stopIfHidden)
    }
  }, [])

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      if (!video.current || hidden(video.current)) {
        play(false)
        return
      }
      const next = Math.min(endOfTape, Math.round((time + 0.15) * 100) / 100)
      const mark = motions.find(m => time < m.at && next >= m.at)
      setTime(mark?.at ?? next)
      if (mark || next === endOfTape) play(false)
    }, 50)
    return () => window.clearTimeout(timer)
  }, [playing, time])

  function jump(t: number) {
    play(false)
    setTime(t)
  }

  function togglePlayback() {
    if (!playing && time >= endOfTape) setTime(0)
    play(!playing)
  }

  function previous() {
    const from = current?.at ?? time
    jump([...motions].reverse().find(m => m.at < from)?.at ?? motions.at(-1)!.at)
  }

  function next() {
    jump(motions.find(m => m.at > time)?.at ?? motions[0].at)
  }

  function capture() {
    play(false)
    if (!current || !video.current) {
      tip('No movement. Jump to a motion mark.')
      return
    }
    const { id } = current
    const src = video.current.toDataURL('image/jpeg', 0.85)
    change(g => ({ ...g, photos: [...g.photos.filter(p => p.id !== id), { id, ...c.evidence[id], src }] }))
    read(id)
  }

  return (
    <Frame title="Security tape" kicker="Calder Court / CAM 01" icon={<Cctv />} kind="vcr">
      <canvas width={360} height={200} ref={video} aria-label={`Lobby security footage at ${clock(Math.floor(time))}`} />
      <input type="range" aria-label="Tape position" min="0" max={endOfTape} step="0.05" value={time}
        onChange={e => jump(Number(e.target.value))} />
      <div className="playback">
        <button type="button" className="square" aria-label="Previous motion" onClick={previous}><SkipBack /></button>
        <button type="button" className="square" aria-label={playing ? 'Pause tape' : 'Play tape'} onClick={togglePlayback}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button type="button" className="square" aria-label="Next motion" onClick={next}><SkipForward /></button>
        <button type="button" className="action primary" onClick={capture}><Camera />Capture still</button>
      </div>
      <p className="tip">Motion marks • Select a frame and capture it as evidence.</p>
      <div className="tabs">
        {motions.map(m => (
          <button type="button" key={m.id} className={m === current ? 'chosen' : ''} aria-pressed={m === current} onClick={() => jump(m.at)}>
            {game.found.includes(m.id) ? '✓ ' : ''}{clock(m.at)}
          </button>
        ))}
      </div>
    </Frame>
  )
}
