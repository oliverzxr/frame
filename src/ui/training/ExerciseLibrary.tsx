import { ArrowDownRight, ArrowUpRight, Bookmark, Check, Dumbbell, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { exerciseSource, matchExercise, mediaByExercise, sortedExercises } from '../../data/exerciseCatalog.ts'
import type { MediaResource } from '../../data/exerciseCatalog.ts'
import { muscleGroups } from '../../domain/records.ts'
import { dayLabel } from '../../domain/records.ts'
import { detailedMuscles, equipmentNames, exerciseProgress, sourceMuscles } from '../../domain/training.ts'
import type { Exercise, WorkoutSession } from '../../domain/training.ts'
import { Dialog } from '../Dialogs.tsx'
import { number, shortDate } from '../format.ts'
import type { TrainingController } from './useTraining.ts'

const sources = Object.keys(detailedMuscles)
const positions = { start: 'Posição inicial', mid: 'Posição intermediária', end: 'Posição final', hold: 'Posição estática', demonstration: 'Demonstração' }

export function exerciseThumb(id: string) { return mediaByExercise[id]?.[0]?.src }

export function ExerciseThumbnail({ id, className = '' }: { id: string; className?: string }) {
  const asset = exerciseThumb(id)
  const [failed, setFailed] = useState(false)
  return <span className={`exercise-thumb ${className}`}>{asset && !failed ? <img src={asset} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <Dumbbell size={21} />}</span>
}

function CatalogFilters({ search, setSearch, muscle, setMuscle, gear, setGear, compact = false }: { search: string; setSearch: (value: string) => void; muscle: string; setMuscle: (value: string) => void; gear: string; setGear: (value: string) => void; compact?: boolean }) {
  return <div className={`catalog-filters ${compact ? 'compact' : ''}`}>
    <label className="search-field"><Search size={17} /><span className="sr-only">Buscar exercício</span><input type="search" placeholder="Buscar exercício" value={search} onChange={event => setSearch(event.target.value)} /></label>
    <label className="select-field"><SlidersHorizontal size={15} /><span className="sr-only">Filtrar músculo</span><select value={muscle} onChange={event => setMuscle(event.target.value)}><option value="">Músculo</option>{muscleGroups.map(item => <option key={item}>{item}</option>)}</select></label>
    <label className="select-field"><Dumbbell size={16} /><span className="sr-only">Filtrar equipamento</span><select value={gear} onChange={event => setGear(event.target.value)}><option value="">Equipamento</option>{Object.entries(equipmentNames).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
  </div>
}

function useCatalog(custom: Exercise[]) {
  const all = useMemo(() => [...custom, ...sortedExercises], [custom])
  const [search, setSearch] = useState('')
  const [muscle, setMuscle] = useState('')
  const [gear, setGear] = useState('')
  const query = useDeferredValue(search)
  const filtered = useMemo(() => all.filter(item => matchExercise(item, query) && (!gear || item.equipment.includes(gear)) &&
    (!muscle || [...item.primary, ...item.secondary, ...(item.alsoTargets ?? [])].some(group => sourceMuscles[group] === muscle))), [all, query, gear, muscle])
  return { search, setSearch, muscle, setMuscle, gear, setGear, filtered }
}

const labels = (items: string[], dictionary: Record<string, string>) => items.map(item => dictionary[item] ?? item).join(', ')

export function ExerciseLibrary({ controller }: { controller: TrainingController }) {
  const { data, change, error } = controller
  const { filtered, ...filters } = useCatalog(data.custom)
  const [list, setList] = useState<'all' | 'favorites' | 'recent'>('all')
  const [shown, setShown] = useState(24)
  const [detail, setDetail] = useState<Exercise>()
  const [custom, setCustom] = useState(false)
  const recentIds = [...new Set([...data.recent, ...data.sessions.flatMap(session => session.lines.map(line => line.exercise.id))])].slice(0, 24)
  const recentOrder = new Map(recentIds.map((id, i) => [id, i]))
  const rows = list === 'favorites' ? filtered.filter(exercise => data.favorites.includes(exercise.id)) : list === 'recent' ? filtered.filter(exercise => recentOrder.has(exercise.id)).sort((a, b) => recentOrder.get(a.id)! - recentOrder.get(b.id)!) : filtered

  function open(exercise: Exercise) { change(store => store.viewExercise(exercise.id)); setDetail(exercise) }

  return <section className="library-page" aria-label="Biblioteca de exercícios">
    <div className="catalog-toolbar"><CatalogFilters {...filters} /><button className="secondary-button" type="button" onClick={() => setCustom(true)}><Plus size={17} />Novo exercício</button></div>
    <div className="catalog-subbar"><div className="training-chips" role="group" aria-label="Mostrar exercícios">
      {[['all', 'Todos'], ['favorites', 'Favoritos'], ['recent', 'Recentes']].map(([id, label]) => <button type="button" key={id} aria-pressed={list === id} onClick={() => { setList(id as typeof list); setShown(24) }}>{label}</button>)}
    </div><span className="catalog-count" role="status">{rows.length} {rows.length === 1 ? 'exercício' : 'exercícios'}</span></div>
    {rows.length ? <div className="exercise-grid">{rows.slice(0, shown).map(exercise => <article className="exercise-card" key={exercise.id}>
      <button className="exercise-card-link" type="button" onClick={() => open(exercise)}><ExerciseThumbnail key={exercise.id} id={exercise.id} /><span className="exercise-card-info"><strong>{exercise.name}</strong><small>{labels(exercise.primary, detailedMuscles) || 'Músculo não informado'}</small><span>{labels(exercise.equipment, equipmentNames) || 'Equipamento não informado'}</span></span><ArrowUpRight size={17} className="exercise-arrow" /></button>
      <button className="icon-button exercise-favorite" type="button" aria-label={`Favoritar ${exercise.name}`} aria-pressed={data.favorites.includes(exercise.id)} onClick={() => change(store => store.favorite(exercise.id))}><Bookmark size={16} /></button>
    </article>)}</div> : <div className="panel training-empty"><Search size={24} /><h2>{list === 'favorites' ? 'Nenhum favorito nesta seleção' : list === 'recent' ? 'Nenhum exercício recente' : 'Nenhum exercício encontrado'}</h2><p>{list === 'recent' ? 'As fichas abertas e os movimentos registrados aparecem aqui.' : 'Experimente ajustar a busca ou os filtros.'}</p><button className="secondary-button" type="button" onClick={() => { filters.setSearch(''); filters.setGear(''); filters.setMuscle(''); setList('all') }}>Ver catálogo</button></div>}
    {rows.length > shown && <button className="secondary-button more-exercises" onClick={() => setShown(value => value + 24)}>Mostrar mais <ArrowDownRight size={16} /></button>}
    {detail && <ExerciseDetails key={detail.id} exercise={detail} sessions={data.sessions} favorite={data.favorites.includes(detail.id)} onFavorite={() => change(store => store.favorite(detail.id))} onClose={() => setDetail(undefined)} />}
    {custom && <CustomExercise error={error} close={() => setCustom(false)} save={exercise => {
      if (!change(store => store.saveCustom(exercise))) return
      setCustom(false); setList('all'); filters.setGear(''); filters.setMuscle(''); filters.setSearch(''); setShown(24); setDetail(exercise)
    }} />}
  </section>
}

function ExerciseFrame({ asset, exerciseName }: { asset: MediaResource; exerciseName: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <div className="exercise-visual media-unavailable">Ilustração indisponível. Os detalhes do exercício continuam acessíveis.</div>
  return <figure className="exercise-visual">{asset.kind.startsWith('video/') ? <video src={asset.src} controls playsInline preload="metadata" aria-label={exerciseName} onError={() => setFailed(true)} /> : <img src={asset.src} width={asset.width} height={asset.height} alt={`${exerciseName}, ${positions[asset.role].toLowerCase()}`} decoding="async" onError={() => setFailed(true)} />}<figcaption>{positions[asset.role]}</figcaption></figure>
}

function LiftProgress({ exercise, sessions }: { exercise: Exercise; sessions: WorkoutSession[] }) {
  const history = exerciseProgress(sessions, exercise.id)
  if (!history.length) return <p className="subtle exercise-progress-empty">Registre séries de trabalho para acompanhar carga e repetições.</p>
  const maxLoad = Math.max(...history.map(point => point.load))
  const maxReps = Math.max(...history.map(point => point.reps))
  return <div className="exercise-progress"><div className="record-pair"><div><strong>{number.format(maxLoad)} kg</strong><span>Maior carga</span></div><div><strong>{maxReps}</strong><span>Maior nº de repetições</span></div></div>
    {history.length > 1 && <div className="progress-series">{(['load', 'reps'] as const).map(metric => {
      const points = history.slice(-12)
      const max = Math.max(1, ...points.map(point => point[metric]))
      return <div key={metric}><span>{metric === 'load' ? 'Carga máxima' : 'Repetições máximas'}</span><svg viewBox="0 0 180 36" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke={metric === 'load' ? 'var(--accent)' : '#b7bac3'} strokeWidth="2" vectorEffect="non-scaling-stroke" points={points.map((point, i) => `${4 + i * 172 / (points.length - 1)},${32 - point[metric] / max * 28}`).join(' ')} /></svg></div>
    })}</div>}
    <ul className="lift-history">{history.slice(-6).reverse().map(item => <li key={item.id}><span>{dayLabel(item.day, shortDate)}</span><strong>{number.format(item.load)} kg</strong><span>{item.reps} reps</span></li>)}</ul>
  </div>
}

export function ExerciseDetails({ exercise, sessions, favorite, onFavorite, onClose }: { exercise: Exercise; sessions: WorkoutSession[]; favorite: boolean; onFavorite: () => void; onClose: () => void }) {
  const media = mediaByExercise[exercise.id] ?? []
  const [position, setPosition] = useState(0)
  const asset = media[position]
  return <Dialog title={exercise.name} description={exercise.original === exercise.name ? (exercise.source === 'custom' ? 'Exercício personalizado' : 'Biblioteca de exercícios') : exercise.original} className="exercise-dialog" close={onClose}>
    <div className="exercise-detail-layout"><div>
      {asset ? <><ExerciseFrame key={asset.id} asset={asset} exerciseName={exercise.name} />{media.length > 1 && <div className="training-chips frame-controls" role="group" aria-label="Posições ilustradas">{media.map((frame, index) => <button key={frame.id} type="button" aria-pressed={position === index} onClick={() => setPosition(index)}>{positions[frame.role]}</button>)}</div>}</> : <div className="exercise-visual media-unavailable"><Dumbbell size={35} /><p>Exercício sem mídia cadastrada</p></div>}
      {exercise.source === 'oei' && <p className="exercise-credit">Ilustrações geradas por IA, em posições estáticas. <a href={exerciseSource.url} target="_blank" rel="noreferrer">Open Exercise Illustrations · CC0 1.0</a>.</p>}
    </div><div className="exercise-facts"><button type="button" className="secondary-button" aria-pressed={favorite} onClick={onFavorite}><Bookmark size={16} />{favorite ? 'Favorito' : 'Salvar favorito'}</button>
      <dl><div><dt>Músculos primários</dt><dd>{labels(exercise.primary, detailedMuscles) || 'Sem classificação'}</dd></div><div><dt>Músculos secundários</dt><dd>{labels(exercise.secondary, detailedMuscles) || 'Sem classificação'}</dd></div>{!!exercise.alsoTargets?.length && <div><dt>Outros músculos indicados</dt><dd>{labels(exercise.alsoTargets, detailedMuscles)}</dd></div>}<div><dt>Equipamento</dt><dd>{labels(exercise.equipment, equipmentNames) || 'Sem informação'}</dd></div>{!!exercise.aliases.length && <div><dt>Também chamado de</dt><dd>{exercise.aliases.join(', ')}</dd></div>}</dl>
      {exercise.unilateral && <p className="exercise-credit">Exercício unilateral. A fonte ilustra um lado.</p>}
      {exercise.notes && <p className="exercise-notes">{exercise.notes}</p>}
      {!!exercise.instructions?.length && <ol>{exercise.instructions.map((step, i) => <li key={i}>{step}</li>)}</ol>}
      <h3>Evolução pessoal</h3><LiftProgress exercise={exercise} sessions={sessions} />
    </div></div>
  </Dialog>
}

function CustomExercise({ save, close, error }: { save: (exercise: Exercise) => void; close: () => void; error: string }) {
  return <Dialog title="Novo exercício" description="Cadastre um movimento para usar nas suas rotinas e sessões." close={close}>
    <form className="dialog-form" onSubmit={event => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const value = (key: string) => String(form.get(key) ?? '').trim()
      const name = value('name'), primary = value('primary'), secondary = value('secondary'), equipment = value('gear')
      save({ id: `custom-${crypto.randomUUID()}`, name, original: name, aliases: value('aliases').split(',').map(alias => alias.trim()).filter(Boolean), primary: primary ? [primary] : [], secondary: secondary && secondary !== primary ? [secondary] : [], equipment: equipment ? [equipment] : [], notes: value('notes'), source: 'custom' })
    }}>
      <label className="field">Nome do exercício<input name="name" required maxLength={100} placeholder="Ex.: Remada unilateral na máquina" /></label>
      <label className="field">Sinônimos <span>Separe por vírgulas</span><input name="aliases" maxLength={100} /></label>
      <div className="field-row">{[['primary', 'Músculo primário'], ['secondary', 'Músculo secundário']].map(([name, label]) => <label className="field" key={name}>{label}<select name={name}><option value="">Sem informação</option>{sources.map(id => <option key={id} value={id}>{detailedMuscles[id]}</option>)}</select></label>)}</div>
      <label className="field">Equipamento<select name="gear"><option value="">Sem informação</option>{Object.entries(equipmentNames).map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label>
      <label className="field">Notas e instruções<textarea name="notes" maxLength={1000} rows={3} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-actions"><button className="primary-button" type="submit"><Check size={17} />Salvar exercício</button></div>
    </form>
  </Dialog>
}

export function ExercisePicker({ controller, select, close, title = 'Selecione um exercício' }: { controller: TrainingController; select: (exercise: Exercise) => void; close: () => void; title?: string }) {
  const { filtered, ...filters } = useCatalog(controller.data.custom)
  const [limit, setLimit] = useState(16)
  const [creating, setCreating] = useState(false)
  return <><Dialog title={title} className="picker-dialog" close={close}>
    <CatalogFilters {...filters} compact /><div className="picker-list">{filtered.slice(0, limit).map(exercise => <button type="button" key={exercise.id} onClick={() => select(exercise)}><ExerciseThumbnail id={exercise.id} /><span><strong>{exercise.name}</strong><small>{labels(exercise.equipment, equipmentNames)}</small></span><Plus size={16} /></button>)}</div>
    {!filtered.length && <p className="exercise-credit" role="status">Nenhum exercício encontrado.</p>}
    <div className="dialog-actions">{filtered.length > limit && <button type="button" className="secondary-button" onClick={() => setLimit(value => value + 24)}>Mostrar mais</button>}<button type="button" className="secondary-button" onClick={() => setCreating(true)}><Plus size={15} /> Criar exercício</button></div>
  </Dialog>{creating && <CustomExercise error={controller.error} close={() => setCreating(false)} save={exercise => {
    if (controller.change(store => store.saveCustom(exercise))) { setCreating(false); select(exercise) }
  }} />}</>
}
