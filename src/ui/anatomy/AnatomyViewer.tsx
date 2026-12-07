import { Minus, Plus, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import type { Muscle } from '../../domain/records.ts'
import type { AnatomyAppearance, createAnatomyScene } from './scene.ts'
import { plateKeys } from './groups.ts'
import type { AnatomySide } from './groups.ts'

type Engine = Awaited<ReturnType<typeof createAnatomyScene>>
const plate = (side: AnatomySide) => `/media/anatomia/full-${side}.webp`

export function AnatomyViewer({ appearance, side, onSelect }: { appearance: AnatomyAppearance; side: AnatomySide; onSelect: (muscle: Muscle) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engine = useRef<Engine>(null)
  const holder = useRef<HTMLDivElement>(null)
  const zoom = useRef(1)
  const frame = useRef(0)
  const turning = useRef(0)
  const pointer = useRef<{ x: number; y: number; yaw: number; pitch: number }>(undefined)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const abort = new AbortController()
    const canvas = canvasRef.current!
    let observer: ResizeObserver | undefined
    let cleanup: Engine | undefined
    setStatus('loading')
    const failed = (event: Event) => { event.preventDefault(); setStatus('error') }
    canvas.addEventListener('webglcontextlost', failed)

    void import('./scene.ts').then(async module => {
      if (abort.signal.aborted) return
      const view = await module.createAnatomyScene(canvas, abort.signal)
      if (abort.signal.aborted) { view.dispose(); return }
      cleanup = view
      engine.current = view
      observer = new ResizeObserver(([box]) => {
        const size = box.contentRect
        view.resize(size.width, size.height, Math.min(window.devicePixelRatio || 1, window.innerWidth < 660 ? 1.35 : 1.65))
        view.render()
      })
      observer.observe(holder.current!)
      setStatus('ready')
    }).catch(() => { if (!abort.signal.aborted) setStatus('error') })

    return () => {
      abort.abort()
      observer?.disconnect()
      cancelAnimationFrame(frame.current)
      cancelAnimationFrame(turning.current)
      frame.current = 0
      canvas.removeEventListener('webglcontextlost', failed)
      cleanup?.dispose()
      engine.current = null
    }
  }, [attempt])

  useEffect(() => {
    if (status !== 'ready') return
    engine.current?.appearance(appearance)
    engine.current?.render()
  }, [appearance, status])

  useEffect(() => {
    if (status !== 'ready') return
    const view = engine.current!
    const from = view.stage.rotation.y
    const pitch = view.stage.rotation.x
    view.setView(side)
    const to = view.stage.rotation.y
    const distance = Math.atan2(Math.sin(to - from), Math.cos(to - from))
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(distance) < .01) { view.render(); return }
    const start = performance.now()
    const rotate = (now: number) => {
      const step = Math.min(1, (now - start) / 285)
      const easing = 1 - (1 - step) ** 3
      view.stage.rotation.set(pitch * (1 - easing), from + distance * easing, 0)
      view.render()
      if (step < 1) turning.current = requestAnimationFrame(rotate)
    }
    turning.current = requestAnimationFrame(rotate)
    return () => cancelAnimationFrame(turning.current)
  }, [side, status])

  function draw() {
    if (frame.current) return
    frame.current = requestAnimationFrame(() => { frame.current = 0; engine.current?.render() })
  }

  function turn(yaw: number, pitch = 0) {
    if (!engine.current) return
    cancelAnimationFrame(turning.current)
    engine.current.stage.rotation.y = yaw
    engine.current.stage.rotation.x = Math.max(-.42, Math.min(.42, pitch))
    draw()
  }

  function scale(delta: number) {
    if (!engine.current) return
    zoom.current = engine.current.adjustZoom(zoom.current + delta)
    draw()
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    const view = engine.current
    if (!view) return
    pointer.current = { x: event.clientX, y: event.clientY, yaw: view.stage.rotation.y, pitch: view.stage.rotation.x }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  return <div className="viewer-stage" ref={holder} data-state={status}>
    {status !== 'ready' && <div className="viewer-fallback"><img src={plate(side)} alt={`Prancha anatômica ${side === 'front' ? 'anterior' : 'posterior'}`} />{appearance.selected && plateKeys[appearance.selected] && <span aria-hidden="true" className="plate-mask" style={{ '--plate-mask': `url(/media/anatomia/full-${side}-${plateKeys[appearance.selected]}.webp)`, '--plate-strength': .6 } as CSSProperties} />}</div>}
    <canvas key={attempt} ref={canvasRef} aria-label="Vista anatômica interativa. Use as setas para girar." tabIndex={status === 'ready' ? 0 : -1} aria-hidden={status !== 'ready'}
      onPointerDown={start} onPointerMove={event => {
        const down = pointer.current
        if (down) turn(down.yaw + (event.clientX - down.x) * .009, down.pitch + (event.clientY - down.y) * .006)
      }} onPointerUp={event => {
        const down = pointer.current
        pointer.current = undefined
        if (!down || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5) return
        const hit = engine.current?.pick(event.clientX, event.clientY)
        if (hit) onSelect(hit)
      }} onPointerCancel={() => { pointer.current = undefined }} onKeyDown={event => {
        const rotation = engine.current?.stage.rotation
        if (!rotation) return
        switch (event.key) {
          case 'ArrowLeft': turn(rotation.y - .18, rotation.x); break
          case 'ArrowRight': turn(rotation.y + .18, rotation.x); break
          case 'ArrowUp': turn(rotation.y, rotation.x - .12); break
          case 'ArrowDown': turn(rotation.y, rotation.x + .12); break
          default: return
        }
        event.preventDefault()
      }} />
    {status === 'loading' && <div className="viewer-message" role="status"><span className="training-spinner" />Preparando modelo</div>}
    {status === 'error' && <div className="viewer-message" role="status">3D indisponível. Vista estática ativa. <button type="button" className="secondary-button" onClick={() => setAttempt(value => value + 1)}>Tentar novamente</button></div>}
    {status === 'ready' && <div className="viewer-tools" aria-label="Controles do modelo">
      <button type="button" aria-label="Diminuir zoom" className="icon-button" onClick={() => scale(-.18)}><Minus size={17} /></button>
      <button type="button" aria-label="Aumentar zoom" className="icon-button" onClick={() => scale(.18)}><Plus size={17} /></button>
      <button type="button" aria-label="Redefinir vista" className="icon-button" onClick={() => { zoom.current = engine.current?.adjustZoom(1) ?? 1; engine.current?.setView(side); draw() }}><RotateCcw size={17} /></button>
    </div>}
  </div>
}
