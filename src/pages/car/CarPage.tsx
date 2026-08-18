const carImageUrl = 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1600&q=80'

const partChanges = [
  { zone: 'Front left', part: 'Knuckle', commit: 'a91f2c4', detail: 'Wheel mount face tightened for 2 mm alignment correction.', status: 'Approved' },
  { zone: 'Front right', part: 'Damper top mount', commit: 'b54af17', detail: 'Edge loading reduced after latest bench validation.', status: 'Queued' },
  { zone: 'Rear left', part: 'Battery cradle', commit: 'd74b902', detail: 'Cable clearance updated for the new rear pack layout.', status: 'In review' },
  { zone: 'Rear right', part: 'Harness sleeve', commit: 'c28ea61', detail: 'Shielding route fix complete near rear bulkhead.', status: 'Approved' },
  { zone: 'Center', part: 'Torque vectoring controller', commit: 'e31cb8a', detail: 'Yaw correction thresholds retuned for tire-pack shift.', status: 'Live' },
]

const buildChecks = [
  { label: 'Suspension geometry', value: 92, tone: 'success' },
  { label: 'Battery integration', value: 88, tone: 'info' },
  { label: 'Telemetry health', value: 96, tone: 'success' },
  { label: 'Cooling flow', value: 81, tone: 'warning' },
]

const changeFeed = [
  { time: '09:42', title: 'Front-left knuckle', detail: 'Updated mount face in chassis CAD and linked to test plan.' },
  { time: '08:15', title: 'Torque vectoring controller', detail: 'Tuned stability response for dry track configuration.' },
  { time: '07:30', title: 'Rear battery cradle', detail: 'Routing change approved and ready for final fabrication.' },
  { time: '06:05', title: 'Can bus harness sleeve', detail: 'Shielding and clip fix completed in the rear bay.' },
]

export default function CarPage() {
  return (
    <div className="max-w-full space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-bold">Current Car</h1>
        <div className="badge badge-outline badge-success">Live build</div>
      </div>

      <p className="max-w-2xl text-base-content/70">
        A snapshot of the parts and system changes currently affecting the active car build.
      </p>

      <div className="card bg-base-100 border border-base-300 rounded-box overflow-hidden">
        <div className="card-body p-0">
          <div className="grid gap-0 xl:grid-cols-[1.5fr_0.8fr]">
            <div className="relative min-h-[420px] bg-gradient-to-br from-base-200 via-base-100 to-primary/5">
              <img
                src={carImageUrl}
                alt="Side profile of a coupe racing car"
                className="h-full w-full object-cover object-center"
              />

              <div className="absolute inset-0 bg-gradient-to-r from-base-100/80 via-transparent to-base-100/25" />
            </div>

            <div className="p-6 lg:p-8">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-base-content/50">Vehicle state</span>
                <div className="badge badge-success badge-outline badge-sm">Running</div>
              </div>

              <div className="space-y-3">
                <div className="stat bg-base-200/40 border border-base-300 rounded-box shadow-sm p-4">
                  <div className="stat-title">Active changes</div>
                  <div className="stat-value text-2xl">12</div>
                  <div className="stat-desc">Across 4 departments</div>
                </div>
                <div className="stat bg-base-200/40 border border-base-300 rounded-box shadow-sm p-4">
                  <div className="stat-title">Open reviews</div>
                  <div className="stat-value text-2xl">3</div>
                  <div className="stat-desc">Waiting on sign-off</div>
                </div>
                <div className="stat bg-base-200/40 border border-base-300 rounded-box shadow-sm p-4">
                  <div className="stat-title">Latest commit</div>
                  <div className="stat-value text-2xl">a91f2c4</div>
                  <div className="stat-desc">Front-left knuckle</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {partChanges.map(change => (
          <div key={change.commit} className="rounded-box border border-base-300 bg-base-200/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-base-content/50">{change.zone}</span>
              <span className={
                'badge badge-xs ' +
                (change.status === 'Live' ? 'badge-success' :
                  change.status === 'Approved' ? 'badge-info' :
                  change.status === 'In review' ? 'badge-warning' : 'badge-neutral')
              }>
                {change.status}
              </span>
            </div>

            <div className="mt-3 font-semibold">{change.part}</div>
            <div className="mt-2 text-sm text-base-content/70">{change.detail}</div>
            <div className="mt-3 font-mono text-[11px] text-base-content/50">{change.commit}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <h2 className="card-title text-lg">Current commit stream</h2>

            <div className="space-y-4 mt-4">
              {partChanges.map(change => (
                <div key={change.commit} className="rounded-box border border-base-300 bg-base-200/40 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{change.part}</span>
                        <span className="badge badge-outline badge-xs">{change.zone}</span>
                      </div>
                      <p className="mt-2 text-sm text-base-content/70">{change.detail}</p>
                    </div>

                    <div className="text-right text-xs text-base-content/50">
                      <div className="font-mono">{change.commit}</div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-base-content/60">Latest commit for this zone</span>
                    <span className={
                      'badge ' +
                      (change.status === 'Live' ? 'badge-success' :
                        change.status === 'Approved' ? 'badge-info' :
                        change.status === 'In review' ? 'badge-warning' : 'badge-neutral')
                    }>
                      {change.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Build health</h2>

              <div className="space-y-4 mt-4">
                {buildChecks.map(check => (
                  <div key={check.label}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span>{check.label}</span>
                      <span className="font-mono text-base-content/60">{check.value}%</span>
                    </div>
                    <progress
                      className={'progress progress-' + check.tone}
                      value={check.value}
                      max="100"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Recent updates</h2>

              <ul className="timeline timeline-compact timeline-vertical mt-4">
                {changeFeed.map(item => (
                  <li key={item.time}>
                    <div className="timeline-start font-mono text-xs text-base-content/50">{item.time}</div>
                    <div className="timeline-middle" />
                    <div className="timeline-end mb-4">
                      <div className="font-semibold">{item.title}</div>
                      <div className="text-sm text-base-content/70">{item.detail}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
