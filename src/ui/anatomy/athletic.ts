import { BufferAttribute, Color, DirectionalLight, HemisphereLight, MeshStandardMaterial, Triangle, Vector3 } from 'three'
import type { Intersection, Mesh, Scene } from 'three'
import { getAthleticRegion } from './athletic-regions.ts'

const graphite = new Color('#43444a')
const matte = new Color('#313238')

export function athleticMaterial(masked = false) {
  return new MeshStandardMaterial({ color: masked ? '#ffffff' : graphite, vertexColors: masked, roughness: .53, metalness: .24 })
}

export function lightAthleticScene(scene: Scene) {
  const key = new DirectionalLight('#fff0e1', 4)
  key.position.set(-3.4, 4.7, 4.4)
  const fill = new DirectionalLight('#d8e2f0', 1.28)
  fill.position.set(3.8, .9, 4)
  const rim = new DirectionalLight('#dbe5fb', 4.6)
  rim.position.set(3, 3.1, -3.9)
  scene.add(key, fill, rim, new HemisphereLight('#c9cdd6', '#353238', 1.25))
}

export function attachAthleticColors(mesh: Mesh) {
  const zones = mesh.geometry.getAttribute('_zone')
  if (!zones || zones.itemSize !== 4 || zones.count !== mesh.geometry.getAttribute('position').count) {
    throw new Error('Mapa muscular incompatível com a malha.')
  }
  const color = new BufferAttribute(new Float32Array(zones.count * 3), 3)
  mesh.geometry.setAttribute('color', color)
  return { zones, color }
}

export function tintAthleticColors({ zones, color }: ReturnType<typeof attachAthleticColors>, accent: string, weights: (region: number) => number, selected = false) {
  const base = selected ? matte : graphite
  const tint = new Color(accent)
  const target = new Color()
  const shade = Array.from({ length: 21 }, (_, id) => weights(id))
  for (let i = 0; i < zones.count; i++) {
    const opacity = shade[zones.getX(i)] * zones.getY(i) / 255
    target.copy(base).lerp(tint, opacity)
    color.setXYZ(i, target.r, target.g, target.b)
  }
  color.needsUpdate = true
}

export function pickAthleticRegion(mesh: Mesh, { face, point }: Intersection) {
  if (!face) return
  const positions = mesh.geometry.getAttribute('position')
  const zones = mesh.geometry.getAttribute('_zone')
  if (!zones) return
  const at = (vertex: number) => new Vector3().fromBufferAttribute(positions, vertex)
  const path = new Triangle(at(face.a), at(face.b), at(face.c))
  const barycentric = path.getBarycoord(mesh.worldToLocal(point.clone()), new Vector3())
  if (!barycentric) return
  const scores = new Map<number, number>()
  for (const [i, vertex] of [face.a, face.b, face.c].entries()) {
    const id = zones.getX(vertex)
    const weight = zones.getY(vertex) / 255 * barycentric.getComponent(i)
    scores.set(id, (scores.get(id) ?? 0) + weight)
  }
  const [region, weight] = [...scores].sort((a, b) => b[1] - a[1])[0]
  const hit = getAthleticRegion(region)
  if (weight >= .18 && hit) return { muscle: hit[1], zone: region }
}
