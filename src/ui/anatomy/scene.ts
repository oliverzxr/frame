import { ACESFilmicToneMapping, Box3, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { Muscle } from '../../domain/records.ts'
import type { MuscleVolume } from '../../domain/dashboard.ts'
import { atlasGroups } from './groups.ts'
import type { AnatomySide } from './groups.ts'

export type AnatomyAppearance = { accent: string; volume: MuscleVolume; selected?: Muscle }
type MuscleMesh = { mesh: Mesh; muscle?: Muscle; material: MeshStandardMaterial }

export async function createAnatomyScene(canvas: HTMLCanvasElement, signal?: AbortSignal, capture = false) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: capture })
  if (!context) throw new Error('WebGL 2 indisponível')
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true, preserveDrawingBuffer: capture })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.20

  const scene = new Scene()
  const stage = new Group()
  scene.add(stage)
  scene.add(new HemisphereLight('#c7d1df', '#1d2229', 1.65))
  const key = new DirectionalLight('#f0f3ff', 3.9)
  key.position.set(-3, 4, 4)
  const fill = new DirectionalLight('#b5c9e6', 1.05)
  fill.position.set(4, .2, 3)
  const edge = new DirectionalLight('#c6d0e0', 3.5)
  edge.position.set(2, 3, -3)
  scene.add(key, fill, edge)

  const meshes: MuscleMesh[] = []
  const textures = new Set<NonNullable<MeshStandardMaterial['normalMap']>>()
  const sourceMaterials = new Set<MeshStandardMaterial>()
  try {
    const response = await fetch('/media/anatomia/model.glb', { signal })
    if (!response.ok) throw new Error(`Modelo indisponível (${response.status})`)
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const model = await loader.parseAsync(await response.arrayBuffer(), '/media/anatomia/')
    stage.add(model.scene)
    model.scene.traverse(object => {
      if (!(object instanceof Mesh)) return
      const sources = Array.isArray(object.material) ? object.material : [object.material]
      for (const source of sources) if (source instanceof MeshStandardMaterial) {
        sourceMaterials.add(source)
        if (source.normalMap) textures.add(source.normalMap)
        if (source.roughnessMap) textures.add(source.roughnessMap)
      }
      const source = sources[0]
      const material = new MeshStandardMaterial({ color: '#676c73', metalness: .32, roughness: .55 })
      if (source instanceof MeshStandardMaterial && source.normalMap) {
        material.normalMap = source.normalMap
        material.normalScale.set(.50, .50)
        material.roughnessMap = source.roughnessMap
      }
      object.material = material
      const muscle = atlasGroups[object.userData.muscle ?? object.parent?.userData.muscle]
      meshes.push({ mesh: object, muscle, material })
    })
    if (!meshes.some(item => item.muscle)) throw new Error('Regiões do modelo indisponíveis')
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
      const half = (torso ? height * .325 : height * .543) / zoom
      camera.top = half
      camera.bottom = -half
      camera.left = -half * aspect
      camera.right = half * aspect
      camera.position.y = torso ? height * .265 : 0
      camera.updateProjectionMatrix()
    }

    function resize(width: number, height: number, dpr = 1) {
      aspect = width / Math.max(1, height)
      renderer.setPixelRatio(dpr)
      renderer.setSize(width, height, false)
      projection()
    }

    function appearance({ accent, volume, selected }: AnatomyAppearance, graded = true) {
      const tint = new Color(accent)
      const base = new Color('#686d73')
      const muted = new Color('#41464d')
      const weights = new Map(volume.map(row => [row.muscle, row.sets]))
      const max = Math.max(1, ...weights.values())
      for (const { muscle, material } of meshes) {
        const sets = muscle ? weights.get(muscle) ?? 0 : 0
        const emphasis = selected ? Number(muscle === selected) : graded && sets ? .16 + .65 * sets / max : 0
        material.color.copy(selected && !emphasis ? muted : base).lerp(tint, emphasis * .64)
        material.emissive.copy(tint).multiplyScalar(emphasis * .075)
        material.roughness = muscle ? .56 : .7
      }
    }

    function render() { renderer.render(scene, camera) }

    function pick(clientX: number, clientY: number) {
      const box = canvas.getBoundingClientRect()
      const pointer = new Vector2((clientX - box.left) / box.width * 2 - 1, -(clientY - box.top) / box.height * 2 + 1)
      const ray = new Raycaster()
      ray.setFromCamera(pointer, camera)
      const hit = ray.intersectObjects(meshes.map(item => item.mesh), false)[0]
      return meshes.find(item => item.mesh === hit?.object)?.muscle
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
      for (const item of meshes) item.mesh.material = item.muscle === muscle ? keep : hide
      render()
      const image = canvas.toDataURL('image/webp', .88)
      for (const item of meshes) item.mesh.material = item.material
      keep.dispose()
      hide.dispose()
      return image
    }

    return {
      stage, resize, render, appearance, pick, setView, adjustZoom, maskImage,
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
