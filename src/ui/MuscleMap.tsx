import { useId, useState } from 'react'
import { ScanLine } from 'lucide-react'
import type { Muscle } from '../domain/records.ts'
import type { MuscleVolume } from '../domain/dashboard.ts'

type Side = 'front' | 'back'

type Region = { muscle: Muscle; path: string; detail?: string }

const common: Region[] = [
  { muscle: 'Ombros', path: 'M32 43 Q24 43 21 48 Q17 53 20 65 Q24 62 29 62 Q32 57 32 43Z', detail: 'M27 46Q22 53 22 61 M30 47Q28 52 27 58' },
  { muscle: 'Braços', path: 'M29 63 Q23 62 20 68 L17 90 Q20 94 23 91 Q29 81 30 70Z M18 94 Q16 94 13 99 Q10 106 8 119 Q12 121 15 120 L23 99 Q24 94 23 93Z', detail: 'M25 66Q24 77 20 88 M18 99L12 116' },
]

const regions: Record<Side, Region[]> = {
  front: [
    ...common,
    { muscle: 'Peito', path: 'M49 45 Q42 41 34 45 Q32 52 30 60 Q38 67 48 62Z', detail: 'M47 49Q39 46 34 49 M47 55Q39 54 32 56 M47 59Q39 61 34 59' },
    { muscle: 'Quadríceps', path: 'M47 112 Q41 106 34 108 Q28 121 29 139 L34 161 Q38 165 41 158 L43 148 Q47 133 47 112Z', detail: 'M35 112Q31 130 36 149 M40 114Q36 131 38 155 M44 118L41 143' },
    { muscle: 'Panturrilhas', path: 'M33 169 Q29 176 31 189 L35 205 L39 201 Q43 184 40 173Z', detail: 'M35 174Q34 186 36 198' },
  ],
  back: [
    ...common,
    { muscle: 'Costas', path: 'M49 33 Q47 39 34 44 L31 61 Q34 73 37 82 Q40 91 46 93 L49 70Z', detail: 'M47 40Q42 48 35 50 M47 48Q44 56 33 57 M46 58Q43 66 34 65 M46 65L38 78 M45 73L42 87' },
    { muscle: 'Posteriores', path: 'M49 99 Q42 95 35 98 Q31 105 32 114 Q35 120 46 117Z M45 121 Q37 124 32 118 Q27 133 32 145 L35 160 Q38 165 41 158 Q46 142 45 121Z', detail: 'M34 109Q39 113 46 111 M35 123Q33 139 37 154 M41 124Q41 142 39 153' },
    { muscle: 'Panturrilhas', path: 'M38 167 Q30 167 30 181 Q30 192 35 203 L39 201 Q43 190 42 177 Q41 169 38 167Z', detail: 'M36 172Q34 187 37 196 M40 176L39 191' },
  ],
}

const halfOutline = 'M50 8 Q41 6 39 15 L40 26 Q41 32 45 34 L44 37 Q38 40 29 42 Q18 43 17 54 L17 65 Q14 81 15 91 Q10 99 8 116 L5 122 L4 133 Q4 136 7 134 L9 127 L10 135 Q13 137 14 130 L16 121 Q20 113 25 100 L26 93 Q31 84 33 74 Q35 84 37 91 Q37 99 32 106 Q27 114 27 131 Q27 147 32 162 Q29 173 29 181 Q29 192 33 205 L32 215 L28 221 Q27 226 36 225 L43 223 Q45 221 42 215 L41 206 Q43 194 44 183 L43 164 Q48 147 49 125 L50 116Z'

function Anatomy({ side, selected, volume }: { side: Side; selected?: Muscle; volume: MuscleVolume }) {
  const id = useId()
  const max = Math.max(1, ...volume.map(row => row.sets))

  return <svg className="anatomy" viewBox="0 0 100 232" aria-hidden="true">
    <defs>
      <linearGradient id={id} x1="0" x2="1" y1="0" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor="#3a3b38" /><stop offset="1" stopColor="#1a1b1b" />
      </linearGradient>
      <g id={`${id}-side`}>
        <path d={halfOutline} fill={`url(#${id})`} stroke="#575851" strokeWidth=".68" />
        <path d="M40 22L44 24 M45 35L49 38 M36 66Q42 69 48 66 M38 69Q42 73 48 72 M38 76Q42 80 48 79 M39 83Q42 87 48 86 M38 91Q43 95 48 93 M38 164L41 166 M35 204L39 206 M33 214L39 212" fill="none" stroke="#898981" strokeWidth=".55" opacity=".55" />
        {regions[side].map(region => {
          const sets = volume.find(row => row.muscle === region.muscle)?.sets ?? 0
          const opacity = !sets ? 0 : selected ? (selected === region.muscle ? .95 : .18) : .25 + .57 * sets / max
          return <g key={region.muscle}>
            <path d={region.path} fill="#30312e" stroke="#62635b" strokeWidth=".54" />
            <path d={region.path} fill="var(--accent)" opacity={opacity} className="muscle-fill" />
            <path d={region.detail} fill="none" stroke={sets ? '#171a11' : '#76776d'} strokeWidth=".55" opacity={sets ? '.65' : '.38'} />
          </g>
        })}
      </g>
    </defs>
    <use href={`#${id}-side`} />
    <use href={`#${id}-side`} transform="translate(100 0) scale(-1 1)" />
    <path d={side === 'front' ? 'M48 43Q50 47 52 43 M50 52V64 M50 70V111' : 'M50 40V94 M48 49h4 M48 58h4 M48 67h4 M48 76h4 M48 85h4'} fill="none" stroke="#7f8179" strokeWidth=".7" opacity=".7" />
  </svg>
}

const frontMuscles = new Set<Muscle>(regions.front.map(region => region.muscle))
const backMuscles = new Set<Muscle>(regions.back.map(region => region.muscle))

export function MuscleMap({ volume, total }: { volume: MuscleVolume; total: number }) {
  const [side, setSide] = useState<Side>('front')
  const [selected, setSelected] = useState<Muscle>()

  function select(muscle: Muscle) {
    if (selected === muscle) return setSelected(undefined)
    if (side === 'front' && !frontMuscles.has(muscle)) setSide('back')
    if (side === 'back' && !backMuscles.has(muscle)) setSide('front')
    setSelected(muscle)
  }

  function rotate(next: Side) {
    setSide(next)
    if (selected && !(next === 'front' ? frontMuscles : backMuscles).has(selected)) setSelected(undefined)
  }

  return <section className="panel muscle-panel" aria-labelledby="muscle-title">
    <div className="panel-heading">
      <div className="panel-title"><span className="tile-icon"><ScanLine size={17} /></span><h2 id="muscle-title">Volume muscular</h2></div>
      <span className="subtle small">Esta semana</span>
    </div>
    {total > 0 ? <>
      <div className="muscle-content">
        <div className="muscle-selector">
          <div className="anatomy-stage"><span className="anatomy-axis" /><Anatomy side={side} selected={selected} volume={volume} /></div>
          <div className="muscle-foot" role="group" aria-label="Vista do mapa muscular">
            <button type="button" aria-pressed={side === 'front'} onClick={() => rotate('front')}>Frente</button>
            <button type="button" aria-pressed={side === 'back'} onClick={() => rotate('back')}>Costas</button>
          </div>
        </div>
        <div className="muscle-data"><div className="muscle-total"><strong>{total}</strong><span>séries diretas</span></div>
          <div className="muscle-list" aria-label="Séries diretas por músculo">
            {volume.filter(row => row.sets > 0).map(({ muscle, sets }) => <button key={muscle} className="muscle-row" type="button" aria-pressed={selected === muscle} onClick={() => select(muscle)}>
              <span className="muscle-row-label">{muscle}</span><span className="muscle-track" aria-hidden="true"><span style={{ width: `${sets / volume[0].sets * 100}%` }} /></span><strong>{sets}<span className="sr-only"> séries</span></strong>
            </button>)}
          </div>
        </div>
      </div>
    </> : <div className="muscle-content muscle-empty"><div className="anatomy-stage"><Anatomy side="front" volume={[]} /></div><p className="subtle">Registre as séries diretas de um treino para preencher o mapa da semana.</p></div>}
  </section>
}
