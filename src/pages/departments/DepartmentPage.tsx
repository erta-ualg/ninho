import { useState } from 'react'

type DepartmentPageProps = {
  title: string
  subtitle: string
  stats: Array<{ label: string; value: string }>
  highlights: string[]
}

export default function DepartmentPage({ title, subtitle, stats, highlights }: DepartmentPageProps) {
  const [scratchpad, setScratchpad] = useState('')

  return (
    <div className="max-w-full space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-bold">{title}</h1>
        <div className="badge badge-outline badge-info">Department</div>
      </div>

      <p className="max-w-2xl text-base-content/70">{subtitle}</p>

      <div className="card bg-base-100 border border-base-300 rounded-box overflow-hidden">
        <div className="card-body">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex-1 min-w-[260px]">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xs font-mono uppercase tracking-[0.18em] text-base-content/50">Overview</span>
                <div className="badge badge-success badge-outline badge-sm">Live</div>
              </div>

              <div className="stats shadow">
                {stats.map(stat => (
                  <div key={stat.label} className="stat">
                    <div className="stat-title">{stat.label}</div>
                    <div className="stat-value">{stat.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full max-w-xl">
              <div className="card bg-base-200/60 border border-base-300 rounded-box h-full">
                <div className="card-body p-4">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <span className="text-xs font-mono uppercase tracking-[0.18em] text-base-content/50">Scratchpad</span>
                  </div>

                  <textarea
                    className="textarea h-28 w-full resize-none"
                    placeholder="Capture notes, decisions, and follow-ups..."
                    value={scratchpad}
                    onChange={event => setScratchpad(event.target.value)}
                  />

                  <div className="label">Optional</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg">Current focus</h2>
          <ul className="list-disc pl-5 text-sm text-base-content/70 space-y-2">
            {highlights.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}