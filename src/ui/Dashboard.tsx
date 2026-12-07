import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, Dumbbell, History, Moon, Scale, Utensils } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { DashboardView, WeightPoint } from '../domain/dashboard.ts'
import type { BodyModel } from '../config/preferences.ts'
import { monthGrid, monthStart, shiftMonth } from '../domain/consistency.ts'
import { calories, dayLabel, duration, shiftDay } from '../domain/records.ts'
import type { Day, Entry, EntryKind, Macros, PlannedWorkout } from '../domain/records.ts'
import { capitalize, clockTime, decimal, number, shortDate, weekdays } from './format.ts'
import { MuscleMap } from './MuscleMap.tsx'
import { Dialog } from './Dialogs.tsx'

export const entryTypes = {
  weight: { title: 'Peso', icon: Scale, instruction: 'Uma pesagem já marca o início da sua evolução.' },
  meal: { title: 'Refeição', icon: Utensils, instruction: 'Some as calorias e os macronutrientes do dia.' },
  sleep: { title: 'Sono', icon: Moon, instruction: 'Acompanhe a duração das suas noites.' },
  workout: { title: 'Treino', icon: Dumbbell, instruction: 'Conte suas sessões e séries da semana.' },
} satisfies Record<EntryKind, { title: string; icon: LucideIcon; instruction: string }>

export function PanelTitle({ icon: Icon, id, children }: { icon: LucideIcon; id: string; children: ReactNode }) {
  return <div className="panel-title"><span className="tile-icon"><Icon size={17} /></span><h2 id={id}>{children}</h2></div>
}

function MetricEmpty({ children, onClick, label }: { children: ReactNode; onClick?: () => void; label?: string }) {
  return <div className="metric-empty"><p>{children}</p>{onClick && <button className="text-button" onClick={onClick}>{label}<ChevronRight size={15} /></button>}</div>
}

const dayNumber = (day: Day) => Date.parse(`${day}T00:00:00Z`) / 86_400_000

export function WeightChart({ points, start, end }: { points: WeightPoint[]; start: Day; end: Day }) {
  const [selected, setSelected] = useState<number>()
  const id = useId()
  const width = 600
  const height = 159
  const kg = points.map(point => point.kg)
  const min = Math.min(...kg)
  const max = Math.max(...kg)
  const step = Math.max(.2, Math.ceil((max - min) * 10 / 2.8) / 10)
  const low = Math.floor((min - step * .25) / step) * step
  const high = low + step * 4
  const ticks = Array.from({ length: 5 }, (_, i) => high - step * i)
  const startNumber = dayNumber(start)
  const span = dayNumber(end) - startNumber
  const x = (day: Day) => 8 + (width - 16) * (dayNumber(day) - startNumber) / span
  const y = (value: number) => 8 + (height - 16) * (high - value) / (high - low)
  const line = points.map((point, i) => `${i ? 'L' : 'M'} ${x(point.day)} ${y(point.kg)}`).join(' ')
  const area = `${line} L ${x(points.at(-1)!.day)} ${height - 8} L ${x(points[0].day)} ${height - 8} Z`
  const active = selected === undefined ? points.at(-1)! : points[selected]
  const divisions = [0, Math.round(span / 3), Math.round(span * 2 / 3), span]

  return <div className="weight-chart" tabIndex={0} role="group"
    aria-label={`Gráfico de peso. ${dayLabel(active.day, shortDate)}, ${decimal.format(active.kg)} quilogramas. Use as setas para ver os registros.`}
    onKeyDown={event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const next = (selected ?? points.length - 1) + (event.key === 'ArrowLeft' ? -1 : 1)
      setSelected(Math.max(0, Math.min(points.length - 1, next)))
    }}>
    <div className="weight-axis" aria-hidden="true">{ticks.map((tick, i) => <span key={i}>{number.format(tick)}</span>)}</div>
    <div className="weight-plot" onPointerMove={event => {
      const bounds = event.currentTarget.getBoundingClientRect()
      const cursor = (event.clientX - bounds.left) / bounds.width * width
      const index = points.reduce((nearest, point, i) => Math.abs(x(point.day) - cursor) < Math.abs(x(points[nearest].day) - cursor) ? i : nearest, 0)
      setSelected(index)
    }} onPointerLeave={event => { if (event.pointerType === 'mouse') setSelected(undefined) }}>
      <svg className="weight-svg" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop stopColor="var(--accent)" stopOpacity=".20"/><stop offset="1" stopColor="var(--accent)" stopOpacity=".014"/></linearGradient></defs>
        {ticks.map((tick, i) => <path key={i} d={`M 0 ${y(tick)} H ${width}`} className="chart-grid" vectorEffect="non-scaling-stroke" />)}
        <path d={area} fill={`url(#${id})`} />
        <path d={line} className="weight-line" pathLength="1" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d={`M ${x(active.day)} ${y(active.kg)} V ${height - 8}`} className="chart-guide" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="chart-marker" style={{ left: `${x(active.day) / width * 100}%`, top: `${y(active.kg) / height * 100}%` }} />
      {selected !== undefined && <span className="chart-tooltip" style={{ left: `clamp(45px, ${x(active.day) / width * 100}%, calc(100% - 45px))`, top: `clamp(24px, ${y(active.kg) / height * 100}%, 100%)` }}>{dayLabel(active.day, shortDate)}<strong>{decimal.format(active.kg)} kg</strong></span>}
    </div>
    <div className="weight-dates" aria-hidden="true">{divisions.map(offset => <span key={offset}>{dayLabel(shiftDay(start, offset), shortDate).replace(' de ', ' ').replace('.', '')}</span>)}</div>
    <span className="sr-only" aria-live="polite">{selected !== undefined && `${dayLabel(active.day, shortDate)}, ${decimal.format(active.kg)} quilogramas`}</span>
  </div>
}

export function WeightPanel({ view, range, onRange, onRecord }: { view: DashboardView; range: 7 | 30; onRange: (range: 7 | 30) => void; onRecord: () => void }) {
  const change = view.delta === undefined ? undefined : Math.round(view.delta * 10) / 10
  return <section className="panel weight-panel" aria-labelledby="weight-title">
    <div className="panel-heading"><PanelTitle id="weight-title" icon={Activity}>Tendência de peso</PanelTitle>
      <div className="segments" role="group" aria-label="Período do peso">
        <button type="button" aria-pressed={range === 7} onClick={() => onRange(7)} aria-label="7 dias">7 d</button>
        <button type="button" aria-pressed={range === 30} onClick={() => onRange(30)} aria-label="30 dias">30 d</button>
      </div>
    </div>
    {view.latestWeight ? <>
      <div className="weight-value">
        <div className="metric weight-metric">{decimal.format(view.latestWeight.kg)} <small>kg</small></div>
        {change !== undefined && <span className="delta">{change < 0 ? <ArrowDownRight size={15} /> : change > 0 ? <ArrowUpRight size={15} /> : null}{change > 0 ? '+' : change < 0 ? '−' : ''}{decimal.format(Math.abs(change))} kg</span>}
      </div>
      <p className="metric-caption">Último registro {view.latestWeight.day === view.day ? 'hoje' : `em ${dayLabel(view.latestWeight.day, shortDate)}`} {change !== undefined && <><span aria-hidden="true">·</span> Variação em {range} dias</>}</p>
      {view.weight.length > 1 ? <WeightChart key={range} points={view.weight} start={view.windowStart} end={view.day} /> : <MetricEmpty onClick={onRecord} label="Registrar peso">{view.weight.length ? 'Faça mais uma pesagem em outro dia para ver a tendência.' : 'Nenhuma pesagem neste período.'}</MetricEmpty>}
    </> : <MetricEmpty onClick={onRecord} label="Registrar peso">Sua tendência aparece depois das primeiras pesagens em dias diferentes.</MetricEmpty>}
  </section>
}

const macroInfo = [
  { key: 'protein', name: 'Proteína', tone: 'accent' },
  { key: 'carbs', name: 'Carboidratos', tone: 'silver' },
  { key: 'fat', name: 'Gordura', tone: 'slate' },
] as const

export function NutritionPanel({ macros, target, onRecord }: { macros?: Macros; target?: Macros; onRecord: () => void }) {
  const intake = macros ? calories(macros) : 0
  const goal = target ? calories(target) : undefined
  const ratio = goal ? Math.round(intake / goal * 100) : undefined
  let offset = 0

  return <section className="panel nutrition-panel" aria-labelledby="nutrition-title">
    <div className="panel-heading"><PanelTitle id="nutrition-title" icon={Utensils}>Nutrição</PanelTitle><span className="subtle small">Hoje</span></div>
    {macros ? <>
      <div className="nutrition-content">
        <div className="nutrition-ring">
          <svg viewBox="0 0 128 128" aria-hidden="true">
            <circle cx="64" cy="64" r="53" pathLength="100" className="ring-track" />
            {macroInfo.map(({ key, tone }) => {
              const fraction = (macros[key] * (key === 'fat' ? 9 : 4)) / (goal ? Math.max(goal, intake) : intake) * 100
              const start = offset
              offset += fraction
              return fraction > 0 && <circle key={key} cx="64" cy="64" r="53" pathLength="100" className={`ring-${tone}`} strokeDasharray={`${Math.max(0, fraction - Math.min(1.3, fraction / 3))} 100`} strokeDashoffset={-start} transform="rotate(-90 64 64)" />
            })}
          </svg>
          <div className="ring-reading"><strong>{number.format(intake)}</strong><span>kcal consumidas</span></div>
        </div>
        <div className="macro-list">
          {macroInfo.map(({ key, name, tone }) => <div className="macro" key={key}>
            <span className={`macro-dot ring-${tone}`} aria-hidden="true"/><div><span>{name}</span><strong>{number.format(macros[key])} g{target && <small> / {target[key]} g</small>}</strong></div>
          </div>)}
        </div>
      </div>
      <div className="panel-foot"><span>{goal ? `Meta de ${number.format(goal)} kcal` : 'Meta diária ainda não definida'}</span>{ratio !== undefined && <strong>{ratio}% da meta</strong>}</div>
    </> : <MetricEmpty onClick={onRecord} label="Registrar refeição">Registre as refeições para somar calorias e macronutrientes de hoje.</MetricEmpty>}
  </section>
}

export function SleepPanel({ view, onRecord }: { view: DashboardView; onRecord: () => void }) {
  const [selectedDay, setSelectedDay] = useState<Day>()
  const target = view.targets?.sleepMinutes
  const high = Math.max(540, target ?? 0, ...view.sleepDays.map(item => item.minutes ?? 0))
  const last = view.lastSleep
  const selected = view.sleepDays.find(item => item.day === selectedDay)

  return <section className="panel sleep-panel" aria-labelledby="sleep-title">
    <div className="panel-heading"><PanelTitle id="sleep-title" icon={Moon}>Sono</PanelTitle><span className="subtle small">7 noites</span></div>
    {last ? <>
      <div className="metric medium-metric">{Math.floor(last.minutes / 60)}<small> h </small>{String(last.minutes % 60).padStart(2, '0')}<small> min</small></div>
      <p className="metric-caption">{last.day === view.day ? 'Última noite' : `Último registro em ${dayLabel(last.day, shortDate)}`}</p>
      {view.sleepAverage !== undefined ? <>
        <div className="sleep-chart" aria-label="Duração do sono por noite" role="group">
          <div className="sleep-columns">
            {target !== undefined && <div className="sleep-target" aria-hidden="true" style={{ bottom: `${target / high * 100}%` }} />}
            {view.sleepDays.map(item => {
              const weekday = capitalize(dayLabel(item.day, { weekday: 'short' }).replace('.', '').slice(0, 3))
              return <button key={item.day} type="button" className="sleep-column" aria-label={`${dayLabel(item.day, shortDate)}, ${item.minutes ? duration(item.minutes) : 'sem registro'}`} aria-pressed={selectedDay === item.day}
                onClick={() => setSelectedDay(current => current === item.day ? undefined : item.day)} title={`${weekday}: ${item.minutes ? duration(item.minutes) : 'sem registro'}`}>
                <span className="sleep-bar" data-latest={item.day === last.day || undefined} data-missing={item.minutes === undefined || undefined} style={{ height: item.minutes ? `${item.minutes / high * 100}%` : '3px' }} />
                <span aria-hidden="true">{weekday}</span>
              </button>
            })}
          </div>
        </div>
        <div className="panel-foot"><span aria-live="polite">{selected ? <>{dayLabel(selected.day, shortDate)} <strong>{selected.minutes ? duration(selected.minutes) : 'Sem registro'}</strong></> : <>Média de <strong>{duration(view.sleepAverage)}</strong></>}</span>{target && <span>Meta {duration(target)}</span>}</div>
      </> : <p className="panel-foot">Nenhum registro nas últimas 7 noites.</p>}
    </> : <MetricEmpty onClick={onRecord} label="Registrar sono">Adicione a duração da última noite para começar seu histórico.</MetricEmpty>}
  </section>
}

function ConsistencyPanel({ view, onRecord }: { view: DashboardView; onRecord: () => void }) {
  const { byDay, firstMonth, current, best } = view.calendar
  const [browsingMonth, setBrowsingMonth] = useState<Day>()
  const [selected, setSelected] = useState<Day>()
  const latestMonth = monthStart(view.day)
  const month = browsingMonth && browsingMonth >= firstMonth && browsingMonth < latestMonth ? browsingMonth : latestMonth
  const weeks = monthGrid(month)
  const prevMonth = month > firstMonth
  const nextMonth = month < latestMonth
  const count = weeks.flat().reduce((total, day) => total + (day ? byDay.get(day)?.length ?? 0 : 0), 0)
  const sessions = selected ? byDay.get(selected) : undefined
  const monthName = capitalize(dayLabel(month, { month: 'long', year: 'numeric' }))
  const monthId = useId()
  const sessionCount = (n: number) => `${n} ${n === 1 ? 'treino' : 'treinos'}`
  const streakLabel = 'Semanas consecutivas de segunda a domingo com pelo menos um treino'

  return <section className="panel consistency-panel" aria-labelledby="consistency-title">
    <div className="panel-heading"><PanelTitle id="consistency-title" icon={CalendarDays}>Consistência</PanelTitle></div>
    <dl className="consistency-summary">
      <div><dt>Treinos no mês</dt><dd>{number.format(count)}</dd></div>
      <div title={streakLabel}><dt>Sequência atual</dt><dd>{number.format(current)} <small>{current === 1 ? 'semana' : 'semanas'}</small></dd></div>
      <div title={streakLabel}><dt>Melhor sequência</dt><dd>{number.format(best)} <small>{best === 1 ? 'semana' : 'semanas'}</small></dd></div>
    </dl>
    <div className="calendar-month">
      <h3 id={monthId} aria-live="polite">{monthName}</h3>
      <div className="calendar-nav">
        <button type="button" className="icon-button" aria-label="Mês anterior" onClick={() => setBrowsingMonth(shiftMonth(month, -1))} disabled={!prevMonth}><ChevronLeft size={16} /></button>
        <button type="button" className="icon-button" aria-label="Próximo mês" onClick={() => setBrowsingMonth(shiftMonth(month, 1))} disabled={!nextMonth}><ChevronRight size={16} /></button>
      </div>
    </div>
    <table className="training-calendar" aria-labelledby={monthId}>
      <thead><tr>{weekdays.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{weeks.map((week, i) => <tr key={i}>{week.map((day, j) => {
        if (!day) return <td key={j} />
        const workouts = byDay.get(day)
        const label = dayLabel(day, { day: 'numeric', month: 'long' })
        const today = day === view.day
        const future = day > view.day
        const date = Number(day.slice(8))
        return <td key={day}>
          {workouts ? <button type="button" className="calendar-day" aria-current={today ? 'date' : undefined} aria-haspopup="dialog"
            aria-label={`${label}, ${sessionCount(workouts.length)}`} title={workouts.map(workout => `${workout.name} · ${duration(workout.minutes)}`).join('\n')}
            onClick={() => setSelected(day)}>{date}{workouts.length > 1 && <span className="calendar-multiple" aria-hidden="true" />}</button>
            : <time className="calendar-day" dateTime={day} aria-current={today ? 'date' : undefined} data-future={future || undefined}
              aria-label={`${label}, ${future ? 'dia futuro' : 'sem treino'}`}>{date}</time>}
        </td>
      })}</tr>)}</tbody>
    </table>
    <div className="panel-foot calendar-foot">
      <span>{count ? <><i aria-hidden="true" />Dia com treino</> : 'Nenhum treino neste mês'}</span>
      <button type="button" className="inline-link" onClick={onRecord} aria-label="Registrar treino">Registrar <ArrowRight size={14} /></button>
    </div>
    {selected && sessions && <Dialog title={capitalize(dayLabel(selected, { weekday: 'long', day: 'numeric', month: 'long' }))}
      description={sessionCount(sessions.length)} className="calendar-detail" close={() => setSelected(undefined)}>
      <ul className="calendar-workouts">{sessions.map(workout => <li key={workout.id}>
        <strong>{workout.name}</strong>
        <span>{duration(workout.minutes)}{workout.volumeKg !== undefined && <> · {number.format(workout.volumeKg)} kg de volume de carga</>}</span>
        {workout.notes && <p>{workout.notes}</p>}
      </li>)}</ul>
    </Dialog>}
  </section>
}

export function PlanPanel({ plans, onOpen }: { plans: PlannedWorkout[]; onOpen: (plan: PlannedWorkout) => void }) {
  const [plan, ...later] = plans
  return <section className="panel plan-panel" aria-labelledby="plan-title">
    <div className="panel-heading"><PanelTitle id="plan-title" icon={CalendarDays}>Próximo treino</PanelTitle></div>
    {plan ? <div className="plan-content">
      <div className="plan-day"><span>{capitalize(dayLabel(plan.day, { month: 'short' }).replace('.', ''))}</span><strong>{dayLabel(plan.day, { day: '2-digit' })}</strong></div>
      <div className="plan-info"><h3>{plan.title}</h3><p>{capitalize(dayLabel(plan.day, { weekday: 'long' }))}</p><div>{plan.minutes !== undefined && <><Clock3 size={14} /> {plan.minutes} min <span>·</span></>}{plan.exercises.length} exercícios</div></div>
      <button className="icon-button plan-open" type="button" aria-label="Ver treino planejado" onClick={() => onOpen(plan)}><ArrowUpRight size={19} /></button>
    </div> : <MetricEmpty>Defina os dias de uma rotina em Treinamento para acompanhar sua agenda.</MetricEmpty>}
    {plan && <p className="plan-preview">{plan.exercises.slice(0, 2).join(' · ')}{plan.exercises.length > 2 && ` · +${plan.exercises.length - 2}`}</p>}
    {!!later.length && <div className="plan-later">{later.map(item => <button type="button" onClick={() => onOpen(item)} key={item.id}><span>{dayLabel(item.day, shortDate)}</span><strong>{item.title}</strong><ChevronRight size={15} /></button>)}</div>}
  </section>
}

function activityLabel(entry: Entry) {
  switch (entry.kind) {
    case 'weight': return ['Peso registrado', `${decimal.format(entry.kg)} kg`]
    case 'sleep': return ['Sono registrado', duration(entry.minutes)]
    case 'meal': return [entry.name, `${number.format(calories(entry.macros))} kcal`]
    case 'workout': return [entry.name, duration(entry.minutes)]
  }
}

export function ActivityPanel({ activity, day }: { activity: Entry[]; day: Day }) {
  return <section className="panel activity-panel" aria-labelledby="activity-title">
    <div className="panel-heading"><PanelTitle id="activity-title" icon={History}>Atividade recente</PanelTitle></div>
    {activity.length ? <ul className="activity-list">{activity.map(entry => {
      const Icon = entryTypes[entry.kind].icon
      const [label, value] = activityLabel(entry)
      return <li key={entry.id}><span className="activity-icon"><Icon size={15} /></span><div><strong>{label}</strong><span>{entry.day === day ? `Hoje, ${clockTime.format(new Date(entry.occurredAt))}` : dayLabel(entry.day, shortDate)}</span></div><span className="activity-value">{value}</span></li>
    })}</ul> : <MetricEmpty>Os registros recentes vão aparecer aqui.</MetricEmpty>}
  </section>
}

export function Dashboard({ view, range, accent, body, onRange, onRecord, onPlan }: { view: DashboardView; range: 7 | 30; accent: string; body?: BodyModel; onRange: (range: 7 | 30) => void; onRecord: (kind: EntryKind) => void; onPlan: (plan: PlannedWorkout) => void }) {
  return <div className="dashboard-grid dashboard-v2">
    {!view.activity.length && <section className="panel empty-intro"><div><h2>Seu primeiro registro</h2><p>Comece pelo que já faz parte do seu dia. Os gráficos ganham forma conforme você registra.</p></div><div className="empty-actions">{Object.entries(entryTypes).map(([kind, { title, icon: Icon }]) => <button key={kind} className="secondary-button" onClick={() => onRecord(kind as EntryKind)}><Icon size={16} />{title}</button>)}</div></section>}
    <MuscleMap volume={view.volume} total={view.totalSets} workouts={view.workouts.length} accent={accent} body={body} />
    <NutritionPanel macros={view.macros} target={view.targets?.macros} onRecord={() => onRecord('meal')} />
    <WeightPanel view={view} range={range} onRange={onRange} onRecord={() => onRecord('weight')} />
    <SleepPanel view={view} onRecord={() => onRecord('sleep')} />
    <ConsistencyPanel view={view} onRecord={() => onRecord('workout')} />
    <PlanPanel plans={view.upcoming} onOpen={onPlan} />
    <ActivityPanel activity={view.activity} day={view.day} />
  </div>
}
