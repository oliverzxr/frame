import { Box, ScanLine } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Muscle } from '../domain/records.ts'
import { muscleGroups } from '../domain/records.ts'
import type { MuscleVolume } from '../domain/dashboard.ts'
import type { BodyModel } from '../config/preferences.ts'
import { AnatomyViewer } from './anatomy/AnatomyViewer.tsx'
import { frontGroups, plateKeys, rearGroups } from './anatomy/groups.ts'
import { platePath } from './anatomy/assets.ts'
import { getAthleticRegion } from './anatomy/athletic-regions.ts'
import type { AnatomySelection } from './anatomy/scene.ts'
import type { AnatomySide } from './anatomy/groups.ts'
import { Dialog } from './Dialogs.tsx'

const lower = new Set<Muscle>(['Quadríceps', 'Posteriores', 'Glúteos', 'Panturrilhas', 'Adutores', 'Tibiais'])

function AnimatedCount({ value }: { value: number }) {
  const current = useRef(value)
  const [visual, setVisual] = useState(value)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { current.current = value; setVisual(value); return }
    const from = current.current
    if (from === value) return
    const start = performance.now()
    let id: number
    const draw = (now: number) => {
      const ratio = Math.min(1, (now - start) / 210)
      current.current = Math.round(from + (value - from) * (1 - (1 - ratio) ** 3))
      setVisual(current.current)
      if (ratio < 1) id = requestAnimationFrame(draw)
    }
    id = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(id)
  }, [value])
  return <strong><span aria-hidden="true">{visual}</span><span className="sr-only">{value}</span></strong>
}

function Views({ side, change }: { side: AnatomySide; change: (side: AnatomySide) => void }) {
  return <div className="muscle-foot" role="group" aria-label="Vista do mapa muscular">
    <button type="button" aria-pressed={side === 'front'} onClick={() => change('front')}>Frente</button>
    <button type="button" aria-pressed={side === 'back'} onClick={() => change('back')}>Costas</button>
  </div>
}

function Plate({ side, selected, volume, body }: { side: AnatomySide; selected?: Muscle; volume: MuscleVolume; body?: BodyModel }) {
  const [failed, setFailed] = useState(false)
  const full = selected !== undefined && lower.has(selected)
  const variant = `${full ? 'full-' : ''}${side}`
  const path = platePath(variant, failed ? undefined : body)
  const visible = volume.filter(row => row.sets && plateKeys[row.muscle] && (side === 'front' ? !rearGroups.has(row.muscle) : !frontGroups.has(row.muscle)))
  const layers = selected ? [{ muscle: selected, sets: volume.find(row => row.muscle === selected)?.sets ?? 0 }] : visible.filter(row => !lower.has(row.muscle)).slice(0, 3)
  const max = Math.max(1, ...volume.map(row => row.sets))
  return <div className="anatomy-plate" data-framing={full ? 'full' : 'torso'} data-body={failed ? undefined : body}>
    <div className="plate-render">
      <img src={`${path}.webp`} alt={`Prancha anatômica ${side === 'front' ? 'anterior' : 'posterior'}`} width={full ? 492 : 650} height={full ? 700 : 616} decoding="async" fetchPriority="high" onError={body && !failed ? () => setFailed(true) : undefined} />
      {layers.map(({ muscle, sets }) => plateKeys[muscle] && <span key={muscle} aria-hidden="true" className="plate-mask" style={{ '--plate-mask': `url(${path}-${plateKeys[muscle]}.webp)`, '--plate-strength': selected ? .68 : .19 + sets / max * .42 } as CSSProperties} />)}
    </div>
  </div>
}

export function MuscleMap({ volume, total, accent, workouts, body }: { volume: MuscleVolume; total: number; accent: string; workouts: number; body?: BodyModel }) {
  const [side, setSide] = useState<AnatomySide>('front')
  const [selection, setSelection] = useState<AnatomySelection>()
  const [inspect, setInspect] = useState(false)
  const selected = selection?.muscle
  const zone = selection?.zone
  const regionalName = zone === undefined ? undefined : getAthleticRegion(zone)?.[0]
  const active = volume.find(row => row.muscle === selected)
  const appearance = useMemo(() => ({ accent, volume, selected, zone }), [accent, volume, selected, zone])
  const max = Math.max(1, ...volume.map(row => row.sets))

  function select(muscle: Muscle) {
    if (selected === muscle && zone === undefined) { setSelection(undefined); return }
    if (rearGroups.has(muscle)) setSide('back')
    if (frontGroups.has(muscle)) setSide('front')
    setSelection({ muscle })
  }

  function rotate(next: AnatomySide) {
    setSide(next)
    if (selected) setSelection((next === 'front' ? rearGroups : frontGroups).has(selected) ? undefined : { muscle: selected })
  }

  function rows(full = false) {
    const list = full ? muscleGroups.map(muscle => ({ muscle, sets: volume.find(row => row.muscle === muscle)?.sets ?? 0 })).sort((a, b) => b.sets - a.sets) : volume.filter(row => row.sets > 0)
    return list.map(({ muscle, sets }) => <button key={muscle} className="muscle-row" type="button" aria-pressed={selected === muscle} onClick={() => select(muscle)}>
      <span>{muscle}</span><span className="muscle-track" aria-hidden="true"><span style={{ width: `${sets / max * 100}%` }} /></span><strong>{sets}<span className="sr-only"> séries</span></strong>
    </button>)
  }

  return <><section className="panel muscle-panel anatomy-hero" aria-labelledby="muscle-title">
    <div className="hero-top"><div className="hero-title"><ScanLine size={16} strokeWidth={1.7} /><h2 id="muscle-title">Volume muscular</h2></div><span>Esta semana</span></div>
    <div className="hero-geometry"><Plate key={`${body}-${side}-${!!(selected && lower.has(selected))}`} side={side} selected={selected} volume={volume} body={body} /></div>
    <div className="hero-information">
      <div className="hero-metric"><AnimatedCount value={selected ? active?.sets ?? 0 : total} /><div><span>{selected ?? 'Séries diretas'}</span><small>{selected ? 'Séries diretas na semana' : `${workouts} ${workouts === 1 ? 'sessão registrada' : 'sessões registradas'}`}</small></div></div>
      {total > 0 ? <div className="muscle-list" aria-label="Séries diretas por músculo">{rows()}</div> : <p className="hero-empty">Registre séries de trabalho para acompanhar a distribuição por grupo.</p>}
    </div>
    <div className="hero-controls"><Views side={side} change={rotate} /><button type="button" className="anatomy-open" onClick={() => setInspect(true)}><Box size={16} /> Explorar em 3D</button></div>
  </section>
    {inspect && <Dialog title="Análise muscular" description="Gire o corpo e selecione um grupo para ver suas séries da semana." className="anatomy-dialog" close={() => setInspect(false)}>
      <div className="viewer-layout"><AnatomyViewer key={body} appearance={appearance} side={side} body={body} onSelect={region =>
        setSelection(current => current?.muscle === region.muscle && current.zone === region.zone ? undefined : region)} />
        <div className="viewer-inspector"><Views side={side} change={rotate} /><div className="hero-metric" aria-live="polite"><AnimatedCount value={selected ? active?.sets ?? 0 : total} /><div><span>{regionalName ?? selected ?? 'Séries diretas'}</span><small>{regionalName ? `Séries do grupo ${selected} na semana` : 'Esta semana'}</small></div></div><div className="muscle-list" aria-label="Grupos e séries">{rows(true)}</div></div>
      </div>
      {body && <p className="viewer-credit">Modelo experimental de {body === 'male' ? <a href="https://skfb.ly/onZKw" target="_blank" rel="noreferrer">Keegan Watson</a> : <a href="https://skfb.ly/px8rU" target="_blank" rel="noreferrer">SA Anatomy</a>}. Regiões aproximadas da superfície. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0 declarada na fonte</a>.</p>}
      <p className="viewer-credit">{body ? 'Modelo de reserva adaptado do ' : 'Modelo adaptado do '}<a href="https://github.com/SirwanAfifi/anatomy-atlas" target="_blank" rel="noreferrer">Anatomy Atlas</a>, Z-Anatomy e BodyParts3D. <a href="/media/anatomia/NOTICE.txt" target="_blank" rel="noreferrer">Créditos e licença CC BY-SA 4.0</a>.</p>
    </Dialog>}
  </>
}
