import * as T from 'three'
import type { Place, Tool } from '../case.ts'
import { targets } from '../spots.ts'
import { buildRoom } from './rooms.ts'

export type ViewProps = {
  place: Place
  paused: boolean
  tool: Tool
  markers: boolean
  sensitivity: number
  onUse: (id: string) => void
  onSnap: (src: string, target: string | null) => void
  onFocus: (id: string | null) => void
}

export type Player = {
  move: (code: string, down: boolean) => void
  interact: () => void
  reset: () => void
}

type Point = { x: number; y: number }
type Drag = Point & { startX: number; startY: number; active: boolean; id: number }
type Pin = Point & { node: HTMLSpanElement; visible: boolean }

const { clamp } = T.MathUtils
const movement = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'])

export function createView(canvas: HTMLCanvasElement, labels: HTMLElement, read: () => ViewProps, failed: () => void) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true })
  if (!gl) throw new Error('WebGL 2 unavailable')

  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: false, alpha: false, preserveDrawingBuffer: true })
  const cam = new T.PerspectiveCamera(60, 1, 0.035, 30)
  const pos = cam.position
  const keys = new Set<string>()
  const pins = new Map<string, Pin>()
  const coarsePointer = window.matchMedia('(pointer:coarse)')
  const ray = new T.Raycaster()
  const aim = new T.Vector2()
  const temp = new T.Vector3()
  const abort = new AbortController()
  const events = { signal: abort.signal }
  const observer = new ResizeObserver(resize)

  let place: Place | undefined
  let room: ReturnType<typeof buildRoom> | undefined
  let selected: string | null = null
  let pointer: Point | null = null
  let drag: Drag | null = null
  let yaw = 0
  let pitch = 0
  let width = 0
  let height = 0
  let dirty = true
  let retarget = true
  let raf = 0
  let last = 0
  let wasPaused = false
  let previousTool: Tool | undefined
  let destroyed = false
  let lost = false

  function endDrag() {
    const id = drag?.id
    drag = null
    if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  }

  function stop() {
    keys.clear()
    endDrag()
    pointer = null
    retarget = true
  }

  function focus(id: string | null, tool: Tool) {
    const cursor = drag?.active ? 'grabbing' : tool === 'camera' ? 'crosshair' : id ? 'pointer' : 'grab'
    if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor
    if (selected === id) return

    if (selected) pins.get(selected)?.node.classList.remove('hot')
    selected = id
    if (id) pins.get(id)?.node.classList.add('hot')
    read().onFocus(id)
  }

  function reset() {
    if (destroyed || lost) return
    stop()
    yaw = 0
    pitch = place === 'flat' ? -0.238 : -0.115
    pos.set(0, 1.61, 3.27)
    dirty = true
  }

  function change(newPlace: Place, tool: Tool) {
    const next = buildRoom(newPlace)
    room?.dispose()
    room = next
    place = newPlace
    reset()
    focus(null, tool)
    pins.clear()
    const markers = document.createDocumentFragment()
    for (const { id } of room.spots) {
      const node = document.createElement('span')
      node.className = 'marker'
      node.dataset.spot = id
      node.dataset.label = targets[newPlace][id]
      node.hidden = true
      markers.append(node)
      pins.set(id, { node, x: 0, y: 0, visible: false })
    }
    labels.replaceChildren(markers)
  }

  function resize() {
    if (destroyed || lost) return
    const w = Math.max(canvas.clientWidth, 1)
    const h = Math.max(canvas.clientHeight, 1)
    if (width === w && height === h) return
    width = w
    height = h
    const scale = Math.min(1, 1184 / Math.max(width, height))
    renderer.setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)), false)
    cam.aspect = width / height
    cam.fov = clamp(64 / cam.aspect, 59, 84)
    cam.updateProjectionMatrix()
    dirty = true
  }

  function draw() {
    if (!room) return
    cam.rotation.set(pitch, yaw, 0, 'YXZ')
    renderer.render(room.scene, cam)
    for (const spot of room.spots) {
      const pin = pins.get(spot.id)!
      temp.copy(spot.center).project(cam)
      pin.x = (1 + temp.x) * width * 0.5
      pin.y = (1 - temp.y) * height * 0.5
      pin.visible = Math.abs(temp.z) <= 1 && Math.abs(temp.x) <= 1 && Math.abs(temp.y) <= 1
      pin.node.hidden = !pin.visible
      if (pin.visible) {
        pin.node.style.transform = `translate3d(${Math.round(pin.x)}px,${Math.round(pin.y)}px,0)`
      }
    }
    dirty = false
    retarget = true
  }

  function pick(x: number, y: number) {
    if (!room) return null
    let best: string | null = null
    let distance = coarsePointer.matches ? 28 : 15
    for (const [id, pin] of pins) {
      if (!pin.visible) continue
      const d = Math.hypot(pin.x - x, pin.y - y)
      if (d < distance) {
        distance = d
        best = id
      }
    }
    if (best) return best

    aim.set(x * 2 / width - 1, 1 - y * 2 / height)
    ray.setFromCamera(aim, cam)
    distance = Infinity
    for (const spot of room.spots) {
      if (!ray.ray.intersectBox(spot.bounds, temp)) continue
      const d = temp.distanceToSquared(pos)
      if (d < distance) {
        distance = d
        best = spot.id
      }
    }
    return best
  }

  function updateFocus(tool: Tool) {
    const x = pointer?.x ?? width / 2
    const y = pointer?.y ?? height / 2
    labels.style.setProperty('--px', `${x}px`)
    labels.style.setProperty('--py', `${y}px`)
    focus(pick(x, y), tool)
    retarget = false
  }

  function snapshot() {
    const picture = document.createElement('canvas')
    const ratio = Math.min(1, 620 / Math.max(width, height))
    picture.width = Math.max(1, Math.round(width * ratio))
    picture.height = Math.max(1, Math.round(height * ratio))
    const g = picture.getContext('2d')
    if (!g) return null
    g.imageSmoothingEnabled = false
    g.drawImage(canvas, 0, 0, picture.width, picture.height)
    return picture.toDataURL('image/jpeg', 0.78)
  }

  function interact() {
    const options = read()
    if (destroyed || lost || options.paused || !room || options.place !== place || drag?.active) return
    if (dirty) draw()
    updateFocus(options.tool)
    if (destroyed || lost) return
    if (options.tool === 'camera') {
      const picture = snapshot()
      if (picture) options.onSnap(picture, selected)
    } else if (selected) {
      options.onUse(selected)
    }
  }

  function move(code: string, down: boolean) {
    if (!down) {
      keys.delete(code)
    } else if (!destroyed && !lost && movement.has(code) && !read().paused) {
      keys.add(code)
      pointer = null
      retarget = true
    }
  }

  function look(dYaw: number, dPitch: number) {
    const nextPitch = clamp(pitch + dPitch, -1.47, 1.35)
    if (dYaw || nextPitch !== pitch) {
      yaw += dYaw
      pitch = nextPitch
      dirty = true
    }
  }

  function step(dt: number) {
    if (!room) return
    const solids = room.solids
    const press = (code: string) => Number(keys.has(code))
    const turn = press('ArrowLeft') - press('ArrowRight')
    const tilt = press('ArrowUp') - press('ArrowDown')
    look(turn * dt * 1.64, tilt * dt * 1.33)

    const forward = press('KeyW') - press('KeyS')
    const strafe = press('KeyD') - press('KeyA')
    if (!forward && !strafe) return
    const travel = dt * 2.55 / Math.max(1, Math.hypot(forward, strafe))
    const dx = (strafe * Math.cos(yaw) - forward * Math.sin(yaw)) * travel
    const dz = (-forward * Math.cos(yaw) - strafe * Math.sin(yaw)) * travel
    const canWalk = (x: number, z: number) => !solids.some(o =>
      x > o.min.x - 0.2 && x < o.max.x + 0.2 && z > o.min.z - 0.2 && z < o.max.z + 0.2,
    )

    const x = clamp(pos.x + dx, -4.19, 4.19)
    const z = clamp(pos.z + dz, -3.39, 3.46)
    if (x !== pos.x && canWalk(x, pos.z)) {
      pos.x = x
      dirty = true
    }
    if (z !== pos.z && canWalk(pos.x, z)) {
      pos.z = z
      dirty = true
    }
  }

  function update(t: number) {
    const { place: nextPlace, paused, tool } = read()
    if (nextPlace !== place) change(nextPlace, tool)
    if (destroyed || lost) return
    if (paused && !wasPaused) {
      stop()
      focus(null, tool)
    }
    if (paused !== wasPaused || tool !== previousTool) retarget = true
    wasPaused = paused
    previousTool = tool
    if (!paused && keys.size) step(clamp((t - last) / 1000, 0, 0.05))
    last = t
    if (dirty) draw()
    if (retarget && !paused) updateFocus(tool)
  }

  function frame(t: number) {
    if (destroyed || lost) return
    update(t)
    if (!destroyed && !lost) raf = requestAnimationFrame(frame)
  }

  function key(e: KeyboardEvent) {
    const down = e.type === 'keydown'
    if (!down) {
      move(e.code, false)
      return
    }
    if (e.defaultPrevented || read().paused || e.ctrlKey || e.metaKey || e.altKey) return
    const target = e.target
    if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'))) return
    if (e.code === 'KeyE') {
      e.preventDefault()
      if (!e.repeat) interact()
    } else if (movement.has(e.code)) {
      e.preventDefault()
      move(e.code, true)
    }
  }

  function locate(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    pointer = x >= 0 && x <= rect.width && y >= 0 && y <= rect.height ? { x, y } : null
    retarget = true
  }

  function pointerDown(e: PointerEvent) {
    if (e.button !== 0 || read().paused || drag) return
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, active: false, id: e.pointerId }
    locate(e)
  }

  function pointerMove(e: PointerEvent) {
    const { paused, sensitivity } = read()
    if (paused) return
    if (!drag) {
      locate(e)
      return
    }
    if (e.pointerId !== drag.id) return
    if (!drag.active && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 4) return

    drag.active = true
    const rate = sensitivity * 0.0039
    look(-(e.clientX - drag.x) * rate, -(e.clientY - drag.y) * rate)
    drag.x = e.clientX
    drag.y = e.clientY
    pointer = null
    retarget = true
  }

  function pointerUp(e: PointerEvent) {
    if (e.pointerId !== drag?.id) return
    const click = !drag.active && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 4
    endDrag()
    locate(e)
    if (click && pointer) interact()
    if (e.pointerType !== 'mouse') clearPointer()
  }

  function clearPointer() {
    pointer = null
    retarget = true
  }

  function cancelPointer(e: PointerEvent) {
    if (e.pointerId !== drag?.id) return
    endDrag()
    clearPointer()
  }

  function contextLost() {
    if (destroyed || lost) return
    lost = true
    cancelAnimationFrame(raf)
    stop()
    failed()
  }

  function destroy() {
    if (destroyed) return
    destroyed = true
    cancelAnimationFrame(raf)
    observer.disconnect()
    abort.abort()
    stop()
    room?.dispose()
    renderer.dispose()
    labels.replaceChildren()
  }

  try {
    window.addEventListener('keydown', key, events)
    window.addEventListener('keyup', key, events)
    window.addEventListener('blur', stop, events)
    canvas.addEventListener('pointerdown', pointerDown, events)
    canvas.addEventListener('pointermove', pointerMove, events)
    canvas.addEventListener('pointerup', pointerUp, events)
    canvas.addEventListener('pointerleave', clearPointer, events)
    canvas.addEventListener('pointercancel', cancelPointer, events)
    canvas.addEventListener('lostpointercapture', cancelPointer, events)
    canvas.addEventListener('webglcontextlost', contextLost, events)
    observer.observe(canvas)
    resize()
    last = performance.now()
    frame(last)
  } catch (err) {
    destroy()
    throw err
  }

  return { move, interact, reset, destroy }
}
