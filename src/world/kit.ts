import * as T from 'three'

export type Spot = { id: string; center: T.Vector3; bounds: T.Box3 }
export type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void

type Block = [
  x: number, y: number, z: number,
  w: number, h: number, d: number,
  color: string, yaw: number, roll: number,
]
type Side = 'wall' | 'floor' | 'left' | 'right' | 'back'

export class Kit {
  scene = new T.Scene()
  spots: Spot[] = []
  solids: T.Box3[] = []
  private cubes: Block[][] = [[], []]
  private seed = 27

  rand = () => {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0
    return (this.seed >>> 0) / 4294967296
  }

  b = (
    x: number, y: number, z: number, w: number, h: number, d: number,
    color: string, glow = false, yaw = 0, roll = 0,
  ) => {
    this.cubes[glow ? 1 : 0].push([x, y, z, w, h, d, color, yaw, roll])
  }

  block = (x: number, z: number, w: number, d: number) => {
    const min = new T.Vector3(x - w / 2, -1, z - d / 2)
    const max = new T.Vector3(x + w / 2, 4, z + d / 2)
    this.solids.push(new T.Box3(min, max))
  }

  spot = (id: string, x: number, y: number, z: number, w: number, h: number, d: number, markerY = y) => {
    const center = new T.Vector3(x, y, z)
    const bounds = new T.Box3().setFromCenterAndSize(center, new T.Vector3(w, h, d))
    center.y = markerY
    this.spots.push({ id, center, bounds })
  }

  light = (x: number, y: number, z: number, color: string, intensity: number, range = 6) => {
    const light = new T.PointLight(color, intensity, range, 1.7)
    light.position.set(x, y, z)
    this.scene.add(light)
  }

  art = (
    x: number, y: number, z: number, w: number, h: number, paint: Paint,
    side: Side = 'wall', glow = true, px = 88,
  ) => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(16, Math.round(w * px))
    canvas.height = Math.max(16, Math.round(h * px))
    const g = canvas.getContext('2d')
    if (!g) throw new Error('Canvas 2D is required to paint room textures')
    g.imageSmoothingEnabled = false
    paint(g, canvas.width, canvas.height)

    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.magFilter = T.NearestFilter
    map.minFilter = T.NearestMipmapLinearFilter

    const options = { map, transparent: true, alphaTest: 0.015, depthWrite: true }
    const material = glow ? new T.MeshBasicMaterial(options) : new T.MeshLambertMaterial(options)
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material)
    mesh.position.set(x, y, z)
    if (side === 'floor') {
      mesh.rotation.x = -Math.PI / 2
    } else {
      mesh.rotation.y = { wall: 0, left: 1, right: -1, back: 2 }[side] * Math.PI / 2
    }
    this.scene.add(mesh)
    return mesh
  }

  sign = (
    x: number, y: number, z: number, w: number, h: number, text: string,
    bg: string, fg: string, side: Exclude<Side, 'floor'> = 'wall',
  ) => this.art(x, y, z, w, h, (g, a, b) => {
    g.fillStyle = bg
    g.fillRect(0, 0, a, b)
    g.fillStyle = fg
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `bold ${Math.floor(Math.min(b * 0.76, a / text.length * 1.48))}px monospace`
    g.fillText(text, a / 2, b * 0.52)
  }, side)

  shadow = (x: number, z: number, w: number, d: number) =>
    this.art(x, 0.012, z, w, d, (g, a, b) => {
      g.save()
      g.scale(a, b)
      const ramp = g.createRadialGradient(0.5, 0.5, 0.06, 0.5, 0.5, 0.51)
      ramp.addColorStop(0, '#100e18ad')
      ramp.addColorStop(1, '#140f1900')
      g.fillStyle = ramp
      g.fillRect(0, 0, 1, 1)
      g.restore()
    }, 'floor', true, 24)

  finish() {
    const cube = new T.BoxGeometry()
    const obj = new T.Object3D()
    this.cubes.forEach((list, k) => {
      const material = k ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial()
      const mesh = new T.InstancedMesh(cube, material, list.length)
      list.forEach(([x, y, z, w, h, d, color, yaw, roll], i) => {
        obj.position.set(x, y, z)
        obj.rotation.set(0, yaw, roll)
        obj.scale.set(w, h, d)
        obj.updateMatrix()
        mesh.setMatrixAt(i, obj.matrix)
        mesh.setColorAt(i, new T.Color(color))
      })
      this.scene.add(mesh)
    })
    this.cubes = [[], []]
  }

  dispose() {
    const geometries = new Set<T.BufferGeometry>()
    this.scene.traverse(obj => {
      if (obj instanceof T.InstancedMesh) obj.dispose()
      if (obj instanceof T.Mesh) {
        geometries.add(obj.geometry)
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const material of materials) {
          if ('map' in material && material.map instanceof T.Texture) material.map.dispose()
          material.dispose()
        }
      }
    })
    for (const geometry of geometries) geometry.dispose()
    this.scene.clear()
  }
}
