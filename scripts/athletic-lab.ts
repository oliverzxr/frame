import { ACESFilmicToneMapping, Box3, Group, Mesh, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { attachAthleticColors, athleticMaterial, lightAthleticScene, tintAthleticColors } from '../src/ui/anatomy/athletic.ts'
import { athleticPath } from '../src/ui/anatomy/assets.ts'
import { getAthleticRegion } from '../src/ui/anatomy/athletic-regions.ts'
import { accents } from '../src/config/preferences.ts'

const canvas = document.createElement('canvas')
const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true })
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1.15
renderer.setSize(449, 640)
const ratio = 449 / 640
const camera = new OrthographicCamera(-1.08 * ratio, 1.08 * ratio, 1.08, -1.08, .01, 12)
camera.position.z = 4
const scene = new Scene()
lightAthleticScene(scene)
const stage = new Group()
scene.add(stage)
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const models = {
  original: ['Anatomia anterior', '/media/anatomia/model.glb'],
  male: ['Masculino · Keegan Watson', `${athleticPath}male.glb`],
  female: ['Feminino · SA Anatomy', `${athleticPath}female.glb`],
}

const previewAccents = ['none', 'lime', 'crimson'] as const
type PreviewAccent = typeof previewAccents[number]
const cache = new Map<PreviewAccent, Map<HTMLImageElement, string>>(
  previewAccents.map(accent => [accent, new Map()]),
)

async function renderBoards() {
  const main = document.querySelector('main')!
  for (const [id, [label, url]] of Object.entries(models)) {
    const { scene: body } = await loader.loadAsync(url)
    const box = new Box3().setFromObject(body, true)
    const center = box.getCenter(new Vector3())
    const scale = 2 / box.getSize(new Vector3()).y
    body.scale.multiplyScalar(scale)
    body.position.sub(center.multiplyScalar(scale))
    const masked = id !== 'original'
    const material = athleticMaterial(masked)
    const attributes: ReturnType<typeof attachAthleticColors>[] = []
    body.traverse(object => {
      if (!(object instanceof Mesh)) return
      object.material = material
      if (masked) attributes.push(attachAthleticColors(object))
    })
    stage.add(body)
    const section = document.createElement('section')
    section.dataset.model = id
    section.innerHTML = `<h2>${label}</h2><div class="views"></div>`
    const views = section.querySelector('.views')!
    const angles = [['front', 'Frente', 0], ['back', 'Costas', Math.PI], ['oblique', 'Oblíqua', .72]] as const
    for (const [side, label] of angles) {
      views.insertAdjacentHTML('beforeend', `<figure ${side === 'oblique' ? 'hidden' : ''}><img data-side="${side}" alt="${label}" width="449" height="640"><figcaption>${label}</figcaption></figure>`)
    }
    for (const mode of previewAccents) {
      const accent = accents.find(option => option.id === mode)?.color ?? '#d0f43c'
      const weight: Record<string, number> = { Peito: .43, Costas: .48, Abdômen: .26, Quadríceps: .31, Ombros: .30 }
      for (const mask of attributes) {
        tintAthleticColors(mask, accent, region => mode === 'none' ? 0 : weight[getAthleticRegion(region)?.[1]] ?? 0)
      }
      for (const [side, , yaw] of angles) {
        const image = views.querySelector<HTMLImageElement>(`[data-side="${side}"]`)!
        stage.rotation.y = yaw
        renderer.render(scene, camera)
        const url = canvas.toDataURL('image/webp', .94)
        if (mode === 'none') image.src = url
        cache.get(mode)!.set(image, url)
      }
    }
    main.append(section)
    stage.remove(body)
    body.traverse(object => { if (object instanceof Mesh) object.geometry.dispose() })
    material.dispose()
  }
}

void renderBoards().then(() => {
  renderer.dispose()
  document.querySelector('#status')!.textContent = 'Pranchas prontas.'
  for (const control of document.querySelectorAll<HTMLButtonElement>('button[data-accent]')) {
    control.addEventListener('click', () => {
      for (const [image, url] of cache.get(control.dataset.accent as PreviewAccent)!) image.src = url
      document.querySelector('button[aria-pressed="true"]')!.setAttribute('aria-pressed', 'false')
      control.setAttribute('aria-pressed', 'true')
    })
  }
}).catch(error => {
  document.querySelector('#status')!.textContent = String(error)
  console.error(error)
})
