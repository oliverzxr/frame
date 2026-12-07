import { ACESFilmicToneMapping, Box3, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { Muscle } from '../../domain/records.ts'
import type { MuscleVolume } from '../../domain/dashboard.ts'
import { atlasGroups } from './groups.ts'
import type { AnatomySide } from './groups.ts'
import type { BodyModel } from '../../config/preferences.ts'
import { atlasPath, athleticPath } from './assets.ts'
import { attachAthleticColors, athleticMaterial, lightAthleticScene, pickAthleticRegion, tintAthleticColors } from './athletic.ts'
import { getAthleticRegion } from './athletic-regions.ts'

export type AnatomyAppearance = { accent: string; volume: MuscleVolume; selected?: Muscle; zone?: number }
export type AnatomySelection = { muscle: Muscle; zone?: number }
type MuscleMesh = { mesh: Mesh; muscle?: Muscle; material: MeshStandardMaterial; mask?: ReturnType<typeof attachAthleticColors> }

export async function createAnatomyScene(canvas: HTMLCanvasElement, signal?: AbortSignal, options: { body?: BodyModel; capture?: boolean; strict?: boolean } = {}) {
  const { capture = false, strict } = options
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: capture })
  if (!context) throw new Error('WebGL 2 indisponível')
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true, preserveDrawingBuffer: capture })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.20

  const scene = new Scene()
  const stage = new Group()
  scene.add(stage)
  const meshes: MuscleMesh[] = []
  const textures = new Set<NonNullable<MeshStandardMaterial['normalMap']>>()
  const sourceMaterials = new Set<MeshStandardMaterial>()
  try {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    async function load(body?: BodyModel) {
      const path = body ? athleticPath : atlasPath
      const response = await fetch(`${path}${body ?? 'model'}.glb`, { signal })
      if (!response.ok) throw new Error(`Modelo indisponível (${response.status})`)
      const result = await loader.parseAsync(await response.arrayBuffer(), path)
      if (body) {
        const staged: Mesh[] = []
        result.scene.traverse(object => { if (object instanceof Mesh) staged.push(object) })
        const valid = staged.length > 0 && staged.every(({ geometry }) => {
          const zones = geometry.getAttribute('_zone')
          return zones?.itemSize === 4 && zones.count === geometry.getAttribute('position')?.count
        })
        if (!valid) {
          for (const mesh of staged) {
            mesh.geometry.dispose()
            if (mesh.material instanceof MeshStandardMaterial) mesh.material.dispose()
          }
          throw new Error('Mapa muscular indisponível.')
        }
      }
      return result
    }

    let body = options.body
    const model = await load(body).catch(error => {
      if (!body || strict || signal?.aborted) throw error
      body = undefined
      return load()
    })
    if (body) {
      renderer.toneMappingExposure = 1.15
      lightAthleticScene(scene)
    } else {
      scene.add(new HemisphereLight('#c7d1df', '#1d2229', 1.65))
      const key = new DirectionalLight('#f0f3ff', 3.9)
      key.position.set(-3, 4, 4)
      const fill = new DirectionalLight('#b5c9e6', 1.05)
      fill.position.set(4, .2, 3)
      const edge = new DirectionalLight('#c6d0e0', 3.5)
      edge.position.set(2, 3, -3)
      scene.add(key, fill, edge)
    }

    stage.add(model.scene)
    model.scene.traverse(object => {
      if (!(object instanceof Mesh)) return
      const sources = Array.isArray(object.material) ? object.material : [object.material]
      for (const source of sources) if (source instanceof MeshStandardMaterial) {
        sourceMaterials.add(source)
        if (source.normalMap) textures.add(source.normalMap)
        if (source.roughnessMap) textures.add(source.roughnessMap)
      }
      const mask = body ? attachAthleticColors(object) : undefined
      const source = sources[0]
      const material = mask ? athleticMaterial(true) : new MeshStandardMaterial({ color: '#676c73', metalness: .32, roughness: .55 })
      if (!mask && source instanceof MeshStandardMaterial && source.normalMap) {
        material.normalMap = source.normalMap
        material.normalScale.set(.50, .50)
        material.roughnessMap = source.roughnessMap
      }
      object.material = material
      const muscle = atlasGroups[object.userData.muscle ?? object.parent?.userData.muscle]
      meshes.push({ mesh: object, muscle, material, mask })
    })
    if (!meshes.some(item => item.muscle || item.mask)) throw new Error('Regiões do modelo indisponíveis')
    if (signal?.aborted) throw new DOMException('Operação cancelada', 'AbortError')
    const bounds = new Box3().setFromObject(model.scene)
    const center = bounds.getCenter(new Vector3())
    model.scene.position.sub(center)
    const height = bounds.getSize(new Vector3()).y
    // A frente do GLB aponta para +Z. O pivô central preserva a rotação de todo o corpo.
    const camera = new OrthographicCamera(-1, 1, 1, -1, .01, 20)
    camera.position.set(0, 0, 4)
    camera.lookAt(0, 0, 0)
    let zoom = 1
    let torso = false
    let aspect = 1

    function projection() {
      const fullSpan = body ? Math.max(height * .543, height * .355 / aspect) : height * .543
      const half = (torso ? height * (body ? .225 : .325) : fullSpan) / zoom
      camera.top = half
      camera.bottom = -half
      camera.left = -half * aspect
      camera.right = half * aspect
      camera.position.y = torso ? height * (body ? .184 : .265) : 0
      camera.updateProjectionMatrix()
    }

    function resize(width: number, height: number, dpr = 1) {
      aspect = width / Math.max(1, height)
      renderer.setPixelRatio(dpr)
      renderer.setSize(width, height, false)
      projection()
    }

    function appearance({ accent, volume, selected, zone }: AnatomyAppearance, graded = true) {
      const tint = new Color(accent)
      const base = new Color('#686d73')
      const muted = new Color('#41464d')
      const weights = new Map(volume.map(row => [row.muscle, row.sets]))
      const max = Math.max(1, ...weights.values())
      for (const { muscle, material, mask } of meshes) {
        if (mask) {
          tintAthleticColors(mask, accent, id => {
            const region = getAthleticRegion(id)?.[1]
            if (!region) return 0
            if (selected) return selected === region && (zone === undefined || zone === id) ? .57 : 0
            const sets = weights.get(region) ?? 0
            return graded && sets ? .11 + .33 * sets / max : 0
          }, !!selected)
          continue
        }
        const sets = muscle ? weights.get(muscle) ?? 0 : 0
        const emphasis = selected ? Number(muscle === selected) : graded && sets ? .16 + .65 * sets / max : 0
        material.color.copy(selected && !emphasis ? muted : base).lerp(tint, emphasis * .64)
        material.emissive.copy(tint).multiplyScalar(emphasis * .075)
        material.roughness = muscle ? .56 : .7
      }
    }

    function render() { renderer.render(scene, camera) }

    function pick(clientX: number, clientY: number): AnatomySelection | undefined {
      const box = canvas.getBoundingClientRect()
      const pointer = new Vector2((clientX - box.left) / box.width * 2 - 1, -(clientY - box.top) / box.height * 2 + 1)
      const ray = new Raycaster()
      ray.setFromCamera(pointer, camera)
      const hit = ray.intersectObjects(meshes.map(item => item.mesh), false)[0]
      const target = meshes.find(item => item.mesh === hit?.object)
      if (target?.mask) return pickAthleticRegion(target.mesh, hit)
      if (target?.muscle) return { muscle: target.muscle }
    }

    function setView(side: AnatomySide, plate = false) {
      torso = plate
      stage.rotation.set(0, side === 'front' ? (plate ? .28 : 0) : Math.PI - (plate ? .24 : 0), 0)
      projection()
    }

    function adjustZoom(value: number) { zoom = Math.max(.85, Math.min(2.2, value)); projection(); return zoom }

    function maskImage(muscle: Muscle) {
      const keep = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false })
      const hide = new MeshBasicMaterial({ color: '#000000', toneMapped: false })
      const masked = new MeshBasicMaterial({ color: '#ffffff', vertexColors: true, toneMapped: false })
      for (const item of meshes) {
        if (!item.mask) {
          item.mesh.material = item.muscle === muscle ? keep : hide
          continue
        }
        const { zones, color } = item.mask
        for (let i = 0; i < zones.count; i++) {
          const strength = getAthleticRegion(zones.getX(i))?.[1] === muscle ? zones.getY(i) / 255 : 0
          color.setXYZ(i, strength, strength, strength)
        }
        color.needsUpdate = true
        item.mesh.material = masked
      }
      render()
      const image = canvas.toDataURL('image/webp', .88)
      for (const item of meshes) item.mesh.material = item.material
      keep.dispose()
      hide.dispose()
      masked.dispose()
      return image
    }

    return {
      stage, resize, render, appearance, pick, setView, adjustZoom, maskImage, body,
      dispose() {
        for (const { mesh, material } of meshes) { mesh.geometry.dispose(); material.dispose() }
        textures.forEach(texture => texture.dispose())
        sourceMaterials.forEach(material => material.dispose())
        renderer.dispose()
        renderer.forceContextLoss()
      },
    }
  } catch (error) {
    for (const { mesh, material } of meshes) { mesh.geometry.dispose(); material.dispose() }
    textures.forEach(texture => texture.dispose())
    sourceMaterials.forEach(material => material.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  }
}
