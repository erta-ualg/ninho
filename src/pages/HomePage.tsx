function HomePage() {
  const operationalState = 3

  const sparkles = [
    { top: '10%', left: '5%', delay: '0s', size: 6 },
    { top: '20%', left: '85%', delay: '1.2s', size: 4 },
    { top: '55%', left: '8%', delay: '0.6s', size: 5 },
    { top: '70%', left: '90%', delay: '2s', size: 4 },
    { top: '40%', left: '92%', delay: '0.3s', size: 6 },
    { top: '85%', left: '3%', delay: '1.8s', size: 5 },
  ]

  return (
    <div className="max-w-full">
      <div className="flex items-center gap-3 mb-2">
        <div className="relative">
          <h1 className="text-4xl font-bold text-transparent bg-clip-text"
            style={{
              backgroundImage: 'linear-gradient(135deg, var(--color-base-content) 0%, var(--color-base-content) 40%, oklch(60% 0.18 230) 50%, var(--color-base-content) 60%, var(--color-base-content) 100%)',
              backgroundSize: '200% 100%',
              WebkitBackgroundClip: 'text',
            }}
          >
            ERTA Dashboard
          </h1>
          <div className="absolute inset-0 rounded animate-shimmer pointer-events-none" style={{ maskImage: 'linear-gradient(135deg, transparent 40%, black 50%, transparent 60%)', WebkitMaskImage: 'linear-gradient(135deg, transparent 40%, black 50%, transparent 60%)' }} />
        </div>
        <div className="badge badge-outline badge-success gap-1">
          <span className="size-2 rounded-full bg-success animate-pulse" />
          main
        </div>
      </div>
      <p className="text-base-content/70 mb-8">Git for Hardware - car configuration & part lifecycle tracker</p>

      <div className="card bg-base-100 border border-base-300 rounded-box mb-8 relative overflow-hidden animate-glow-border">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-info/5 pointer-events-none" />

        {sparkles.map((s, i) => (
          <SparkleDot key={i} top={s.top} left={s.left} delay={s.delay} size={s.size} />
        ))}

        <div className="card-body relative">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-sm font-mono text-base-content/50">HEAD →</span>
                <div className="badge badge-success badge-outline badge-sm">main</div>
                <span className="text-sm font-mono text-base-content/50">b465bbd</span>
              </div>
              <div className="stats shadow">
                <div className="stat">
                  <div className="stat-title">Configs</div>
                  <div className="stat-value">3</div>
                  <div className="stat-desc flex items-center gap-1">
                    <span className="text-success">↑</span> 1 this month
                  </div>
                </div>
                <div className="stat">
                  <div className="stat-title">Parts</div>
                  <div className="stat-value">147</div>
                  <div className="stat-desc flex items-center gap-1">
                    <span className="text-success">↑</span> 12 this week
                  </div>
                </div>
                <div className="stat">
                  <div className="stat-title">Revisions</div>
                  <div className="stat-value">12</div>
                  <div className="stat-desc flex items-center gap-1">
                    <span className="text-success">↑</span> 4 today
                  </div>
                </div>
                <div className="stat">
                  <div className="stat-title">Reviews</div>
                  <div className="stat-value">4</div>
                  <div className="stat-desc flex items-center gap-1">
                    <span className="text-warning">●</span> 3 overdue
                  </div>
                </div>
              </div>
            </div>

            <GitTree />
          </div>

          <div className="divider my-2" />

          <OperationalTicker state={operationalState} />
        </div>
      </div>

      <ColorTester />
    </div>
  )
}

const colorSwatches = [
  { name: 'primary', class: 'bg-primary' },
  { name: 'secondary', class: 'bg-secondary' },
  { name: 'accent', class: 'bg-accent' },
  { name: 'neutral', class: 'bg-neutral' },
  { name: 'info', class: 'bg-info' },
  { name: 'success', class: 'bg-success' },
  { name: 'warning', class: 'bg-warning' },
  { name: 'error', class: 'bg-error' },
]

function ColorTester() {
  return (
    <div className="card bg-base-100 border border-base-300 rounded-box">
      <div className="card-body">
        <h2 className="text-sm font-mono text-base-content/50 tracking-wider uppercase mb-2">Theme Colors</h2>
        <div className="flex flex-wrap gap-3">
          {colorSwatches.map(c => (
            <div key={c.name} className="flex items-center gap-2">
              <div className={`size-6 rounded ${c.class}`} />
              <span className="text-xs font-mono text-base-content/70">{c.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function SparkleDot({ top, left, delay, size }: { top: string; left: string; delay: string; size: number }) {
  return (
    <div
      className="absolute pointer-events-none"
      style={{ top, left, animation: `float 4s ease-in-out ${delay} infinite` }}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="oklch(60% 0.18 230/0.5)" stroke="none" className="opacity-0" style={{ animation: `inherit` }}>
        <path d="M12 0l1.5 9.9L24 12l-10.5 2.1L12 24l-1.5-9.9L0 12l10.5-2.1z" />
      </svg>
    </div>
  )
}

const departments = ['Suspension', 'Brakes', 'Powertrain', 'Electronics', 'Cooling', 'Bodywork']

const commitData = [
  [0,0,2,3,5,1,0,0,4,6,2,1,0,3,4,2,0,0,1,5,3,2,0,0,4,6,2,1,0,3],
  [1,2,0,0,3,4,2,1,0,0,5,3,2,0,0,1,4,2,0,0,3,5,1,0,0,2,4,3,1,0],
  [0,0,1,2,0,0,3,4,2,1,0,0,5,3,2,0,0,1,4,2,0,0,3,5,1,0,0,2,4,3],
  [3,4,2,1,0,0,5,3,2,0,0,1,4,2,0,0,3,5,1,0,0,2,4,3,0,0,1,2,0,0],
  [0,0,0,1,2,0,0,0,3,4,2,1,0,0,0,5,3,2,0,0,0,1,4,2,0,0,0,3,5,1],
  [2,1,0,0,0,3,4,2,0,0,0,5,3,2,1,0,0,0,4,2,0,0,0,3,5,2,1,0,0,0],
]

const levels = ['bg-base-300', 'bg-blue-950', 'bg-blue-800', 'bg-blue-600', 'bg-blue-400']

function cellLevel(count: number): number {
  if (count === 0) return 0
  if (count <= 2) return 1
  if (count <= 4) return 2
  if (count <= 6) return 3
  return 4
}

function GitTree() {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-mono text-base-content/50">commits by department - this month</span>
      <div className="flex gap-1">
        <div className="flex flex-col gap-[3px] mr-1">
          {departments.map((d, i) => (
            <div key={i} className="h-3 flex items-center">
              <span className="text-[9px] font-mono text-base-content/50 whitespace-nowrap pr-2 w-20 text-right">{d}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-[3px]">
          {Array.from({ length: 30 }, (_, day) => (
            <div key={day} className="flex flex-col gap-[3px]">
              {commitData.map((dept, di) => (
                <div
                  key={di}
                  className={`size-3 rounded-sm ${levels[cellLevel(dept[day])]} transition-colors duration-200 hover:ring-1 hover:ring-base-content/30`}
                  title={`${departments[di]}: ${dept[day]} commits on day ${day + 1}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1 self-end text-[10px] text-base-content/50 font-mono">
        <span>0</span>
        {levels.map((cls, i) => (
          <div key={i} className={`size-2.5 rounded-sm ${cls}`} />
        ))}
        <span>6+</span>
      </div>
    </div>
  )
}

function OperationalTicker({ state }: { state: number }) {
  const stages = [
    'Stripped',
    'Wrenching',
    'Systems Check',
    'Track Ready',
    'Busted',
  ]

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-mono text-base-content/50 tracking-wider uppercase">Operational Status</span>
        <div className="badge badge-xs font-mono">{state}/5</div>
      </div>
      <ul className="steps">
        {stages.map((label, i) => (
          <li key={i} className={'step' + (i < state ? (i === 4 ? ' step-error' : ' step-success') : '')}>{label}</li>
        ))}
      </ul>
    </div>
  )
}

export default HomePage
