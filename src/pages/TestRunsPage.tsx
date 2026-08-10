function TestRunsPage() {
  return (
    <div className="max-w-full">
      <div className="flex items-center gap-3 mb-6">
        <h1 className="text-3xl font-bold">Test Runs</h1>
        <div className="badge badge-outline badge-info gap-1">
          <span className="size-2 rounded-full bg-info" />
          24 runs
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box mb-6">
        <div className="card-body">
          <div className="flex flex-wrap items-center gap-3">
            <label className="input input-bordered flex items-center gap-2 flex-1 min-w-[200px]">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-4 shrink-0 opacity-50">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input type="text" className="grow" placeholder="Search test runs…" />
              <kbd className="kbd kbd-sm">⌘K</kbd>
            </label>

            <select className="select select-bordered w-36" defaultValue="">
              <option value="">All configs</option>
              <option>Theoretical</option>
              <option>Real</option>
            </select>

            <select className="select select-bordered w-36" defaultValue="">
              <option value="">All status</option>
              <option>Completed</option>
              <option>In Progress</option>
              <option>Failed</option>
              <option>Planned</option>
            </select>

            <button className="btn btn-outline btn-sm gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-4">
                <line x1="4" y1="21" x2="4" y2="14" />
                <line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" />
                <line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" />
                <line x1="9" y1="8" x2="15" y2="8" />
                <line x1="17" y1="16" x2="23" y2="16" />
              </svg>
              Filters
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        {runs.map(run => (
          <RunCard key={run.id} run={run} />
        ))}
      </div>

      <div className="flex items-center justify-between mt-4 px-2">
        <span className="text-xs text-base-content/50 font-mono">1–6 of 24 runs</span>
        <div className="join">
          <button className="join-item btn btn-sm">«</button>
          <button className="join-item btn btn-sm btn-active">1</button>
          <button className="join-item btn btn-sm">2</button>
          <button className="join-item btn btn-sm">3</button>
          <button className="join-item btn btn-sm">4</button>
          <button className="join-item btn btn-sm">»</button>
        </div>
      </div>
    </div>
  )
}

const statusStyles: Record<string, string> = {
  Completed: 'badge-success',
  'In Progress': 'badge-info',
  Failed: 'badge-error',
  Planned: 'badge-ghost',
}

const runs = [
  {
    id: 1, config: 'Real', commit: 'b465bbd', date: 'Today, 14:32', driver: 'João T.', track: 'Autódromo do Estoril',
    status: 'In Progress', distance: 4.2, lapTime: '-', telemetryFile: 'runs/2026/erta24_est_20260810.telemetry',
    maxStats: { speed: 98, coolant: 72, battery: 38, inverter: 44 },
    weather: { temp: 26, condition: 'Partly Cloudy', wind: '12 km/h' },
    notes: 'Shakedown lap. Adjusting damper settings between runs.',
  },
  {
    id: 2, config: 'Real', commit: 'f8e2a91', date: 'Today, 11:15', driver: 'Maria S.', track: 'Autódromo do Estoril',
    status: 'Completed', distance: 18.6, lapTime: '1:24.7', telemetryFile: 'runs/2026/erta24_est_20260810_s2.telemetry',
    maxStats: { speed: 112, coolant: 84, battery: 42, inverter: 51 },
    weather: { temp: 28, condition: 'Sunny', wind: '8 km/h' },
    notes: 'Full session. New aero config performed well in sector 2.',
  },
  {
    id: 3, config: 'Real', commit: 'a91c3e7', date: 'Yesterday, 16:20', driver: 'João T.', track: 'Autódromo do Estoril',
    status: 'Failed', distance: 1.3, lapTime: '-', telemetryFile: 'runs/2026/erta24_est_20260809_fail.telemetry',
    maxStats: { speed: 76, coolant: 98, battery: 56, inverter: 72 },
    weather: { temp: 31, condition: 'Overcast', wind: '18 km/h' },
    notes: 'Thermal runaway detected. Session aborted. Investigating cooling circuit.',
  },
  {
    id: 4, config: 'Theoretical', commit: '7d2f1bc', date: 'Yesterday, 10:00', driver: 'Ana L.', track: 'Parque de Exposições',
    status: 'Completed', distance: 12.0, lapTime: '1:38.2', telemetryFile: 'runs/2026/erta23_pex_20260809.telemetry',
    maxStats: { speed: 89, coolant: 65, battery: 31, inverter: 36 },
    weather: { temp: 22, condition: 'Clear', wind: '5 km/h' },
    notes: 'Skidpad testing. Consistent lateral grip within target.',
  },
  {
    id: 5, config: 'Real', commit: 'c4e8f3b', date: '2 days ago', driver: 'João T.', track: 'Autódromo do Estoril',
    status: 'Completed', distance: 22.4, lapTime: '1:21.3', telemetryFile: 'runs/2026/erta24_est_20260808_endurance.telemetry',
    maxStats: { speed: 121, coolant: 91, battery: 47, inverter: 58 },
    weather: { temp: 25, condition: 'Sunny', wind: '10 km/h' },
    notes: 'Endurance simulation. 22 km completed. Battery stratification within limits.',
  },
  {
    id: 6, config: 'Theoretical', commit: '3e8f9aa', date: '3 days ago', driver: 'Maria S.', track: 'Parque de Exposições',
    status: 'Completed', distance: 6.8, lapTime: '-', telemetryFile: 'runs/2026/erta23_pex_20260807_brake.telemetry',
    maxStats: { speed: 67, coolant: 58, battery: 26, inverter: 30 },
    weather: { temp: 19, condition: 'Drizzle', wind: '14 km/h' },
    notes: 'Brake bedding procedure. New pads and rotors.',
  },
]

function WeatherIcon({ condition }: { condition: string }) {
  if (condition === 'Sunny') {
    return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.5" fill="none" stroke="currentColor" className="size-3.5"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>
  }
  if (condition === 'Partly Cloudy') {
    return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.5" fill="none" stroke="currentColor" className="size-3.5"><path d="M16.5 12.5a4.92 4.92 0 0 0-9.54-1.48A3.5 3.5 0 0 0 7 18.5h9.5a3.5 3.5 0 1 0 0-7z" /><line x1="12" y1="3" x2="12" y2="4" /><line x1="5.64" y1="5.64" x2="6.76" y2="6.76" /><line x1="3" y1="12" x2="4" y2="12" /></svg>
  }
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.5" fill="none" stroke="currentColor" className="size-3.5"><path d="M17.5 17.5A4.5 4.5 0 0 0 13 8h-1.5A4.5 4.5 0 0 0 7 12.5" /><path d="M7 12.5a3.5 3.5 0 0 0 0 5h11a3 3 0 0 0 0-6" /><line x1="12" y1="3" x2="12" y2="4" /><line x1="5.64" y1="5.64" x2="6.76" y2="6.76" /></svg>
}

function RunCard({ run }: { run: typeof runs[0] }) {
  const modalId = `run-modal-${run.id}`

  return (
    <>
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body p-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <h3 className="card-title text-sm">{run.config}</h3>
                <div className={`badge badge-xs ${statusStyles[run.status]}`}>{run.status}</div>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-base-content/60 font-mono">
                <span>{run.date}</span>
                <span>#{run.commit}</span>
                <span>{run.driver}</span>
                <span>{run.track}</span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-base-content/40">Speed</span>
                  <span className="text-sm font-bold font-mono text-info">{run.maxStats.speed}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-base-content/40">Coolant</span>
                  <span className="text-sm font-bold font-mono text-warning">{run.maxStats.coolant}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-base-content/40">Battery</span>
                  <span className="text-sm font-bold font-mono text-success">{run.maxStats.battery}</span>
                </div>
                <div className="flex items-center gap-1 text-base-content/60">
                  <WeatherIcon condition={run.weather.condition} />
                  <span className="text-xs font-mono">{run.weather.temp}°</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="text-right">
                <div className="text-base font-bold font-mono tracking-tight">{run.lapTime || '-'}</div>
                <div className="text-[9px] font-mono text-base-content/40 uppercase leading-none">best lap</div>
              </div>
              <button className="btn btn-ghost btn-xs" onClick={() => (document.getElementById(modalId) as HTMLDialogElement)?.showModal()}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-3.5">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <dialog id={modalId} className="modal">
        <div className="modal-box w-11/12 max-w-3xl">
          <form method="dialog">
            <button className="btn btn-sm btn-circle btn-ghost absolute right-4 top-4">✕</button>
          </form>

          <div className="flex items-center gap-3 mb-1">
            <h3 className="text-xl font-bold">{run.config}</h3>
            <div className={`badge ${statusStyles[run.status]}`}>{run.status}</div>
          </div>
          <p className="text-sm text-base-content/60 font-mono mb-6">{run.date} - {run.track} - {run.driver}</p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="stat bg-base-200 rounded-box p-3">
              <div className="stat-title text-[10px]">Max Speed</div>
              <div className="stat-value text-lg">{run.maxStats.speed} <span className="text-xs font-normal text-base-content/50">km/h</span></div>
            </div>
            <div className="stat bg-base-200 rounded-box p-3">
              <div className="stat-title text-[10px]">Peak Coolant</div>
              <div className="stat-value text-lg">{run.maxStats.coolant} <span className="text-xs font-normal text-base-content/50">°C</span></div>
            </div>
            <div className="stat bg-base-200 rounded-box p-3">
              <div className="stat-title text-[10px]">Peak Battery</div>
              <div className="stat-value text-lg">{run.maxStats.battery} <span className="text-xs font-normal text-base-content/50">°C</span></div>
            </div>
            <div className="stat bg-base-200 rounded-box p-3">
              <div className="stat-title text-[10px]">Best Lap</div>
              <div className="stat-value text-lg">{run.lapTime || '-'}</div>
            </div>
          </div>

          <div className="space-y-3 mb-6">
            <span className="text-xs font-mono text-base-content/50 tracking-wider uppercase">Max Values - Session Peak</span>
            {[
              { label: 'Speed', value: run.maxStats.speed, limit: 140, color: 'bg-info' },
              { label: 'Coolant', value: run.maxStats.coolant, limit: 105, color: 'bg-warning' },
              { label: 'Battery', value: run.maxStats.battery, limit: 60, color: 'bg-success' },
              { label: 'Inverter', value: run.maxStats.inverter, limit: 85, color: 'bg-accent' },
            ].map(t => (
              <div key={t.label} className="flex items-center gap-3">
                <span className="text-xs font-mono w-16 text-base-content/60">{t.label}</span>
                <div className="flex-1 h-2.5 rounded-full bg-base-300 overflow-hidden">
                  <div className={`h-full rounded-full ${t.color}`}
                    style={{ width: `${Math.min(100, (t.value / t.limit) * 100)}%` }}
                  />
                </div>
                <span className="text-xs font-mono text-base-content/80 w-16 text-right">{t.value}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-base-200 rounded-box p-3">
              <span className="text-[10px] font-mono text-base-content/50 uppercase tracking-wider">Config Commit</span>
              <div className="flex items-center gap-2 mt-1">
                <span className="font-mono text-sm text-info">#{run.commit}</span>
                <div className="badge badge-xs badge-outline">HEAD</div>
              </div>
            </div>
            <div className="bg-base-200 rounded-box p-3">
              <span className="text-[10px] font-mono text-base-content/50 uppercase tracking-wider">Distance</span>
              <div className="font-mono text-sm mt-1">{run.distance} km</div>
            </div>
            <div className="bg-base-200 rounded-box p-3">
              <span className="text-[10px] font-mono text-base-content/50 uppercase tracking-wider">Weather</span>
              <div className="flex items-center gap-1.5 mt-1">
                <WeatherIcon condition={run.weather.condition} />
                <span className="font-mono text-sm">{run.weather.temp}°C</span>
                <span className="text-xs text-base-content/50">{run.weather.condition}</span>
              </div>
            </div>
            <div className="bg-base-200 rounded-box p-3">
              <span className="text-[10px] font-mono text-base-content/50 uppercase tracking-wider">Wind</span>
              <div className="font-mono text-sm mt-1">{run.weather.wind}</div>
            </div>
          </div>

          <div className="bg-base-200 rounded-box p-3 mb-4">
            <span className="text-[10px] font-mono text-base-content/50 uppercase tracking-wider">Session Notes</span>
            <p className="text-sm text-base-content/80 mt-1">{run.notes}</p>
          </div>

          <div className="bg-base-200 rounded-box p-3 mb-4">
            <span className="text-[10px] font-mono text-base-content/50 uppercase tracking-wider">Telemetry Source</span>
            <div className="flex items-center gap-2 mt-1">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="size-3.5 shrink-0 text-base-content/50">
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span className="font-mono text-xs text-base-content/60">{run.telemetryFile}</span>
            </div>
          </div>

          <div className="modal-action">
            <form method="dialog">
              <button className="btn btn-sm">Close</button>
            </form>
            <button className="btn btn-sm btn-outline btn-info">Export telemetry</button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
    </>
  )
}

export default TestRunsPage
