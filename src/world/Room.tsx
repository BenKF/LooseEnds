import { useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { targets } from '../spots.ts'
import { createView } from './view.ts'
import type { Player, ViewProps } from './view.ts'
import './room.css'

export default function Room(props: ViewProps & { player: RefObject<Player | null> }) {
  const options = useRef(props)
  const canvas = useRef<HTMLCanvasElement>(null)
  const markers = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)
  const { player } = props

  useLayoutEffect(() => {
    options.current = props
  })

  useLayoutEffect(() => {
    if (fallback || !canvas.current || !markers.current) return
    let active = true
    let control: ReturnType<typeof createView> | undefined
    const fail = () => {
      if (active) setFallback(true)
    }
    try {
      control = createView(canvas.current, markers.current, () => options.current, fail)
      player.current = control
    } catch (err) {
      console.warn('Room view unavailable', err)
      fail()
    }
    return () => {
      active = false
      if (control && player.current === control) player.current = null
      control?.destroy()
    }
  }, [fallback, player])

  if (fallback) {
    return (
      <div className="scene-fallback">
        <section>
          <h2>Room index</h2>
          <p>3D view unavailable. You can still investigate by selecting objects here.</p>
          {Object.entries(targets[props.place]).map(([id, label]) => (
            <button key={id} type="button" disabled={props.paused} onClick={() => props.onUse(id)}>
              {label}
            </button>
          ))}
        </section>
      </div>
    )
  }

  return (
    <div className={`room-view tool-${props.tool}${props.paused ? ' resting' : ''}`}>
      <canvas
        aria-label="First-person view. Drag or use arrow keys to look, WASD to move. Click or press E to examine."
        ref={canvas}
      />
      <div className={`room-pins${props.markers ? '' : ' unmarked'}`} aria-hidden="true" ref={markers} />
      <span className="sight" aria-hidden="true" />
    </div>
  )
}
