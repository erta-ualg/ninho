import { useEffect, useMemo, useState } from 'react'
import { getParts, type Part } from '../../lib/parts'
import { getSystemStatuses, type SystemStatus } from '../../lib/systemStatus'
import { useAuth } from '../../lib/authContext'
import { DEPARTMENT_LABELS, DEPARTMENT_SYSTEM_CODES, departmentDisplay } from '../../lib/departments'

type Props = {
  onNavigate: (page: string) => void
}

const DEPARTMENTS = ['deps-dynamics', 'deps-cha6aero', 'deps-powtelec', 'deps-software', 'deps-marketing', 'deps-management']

const HUBS = [
  { page: 'car', label: 'Car', detail: 'Build state & completion' },
  { page: 'parts-active', label: 'Parts BOM', detail: 'Full bill of materials' },
  { page: 'commits', label: 'Commits', detail: 'Engineering history' },
  { page: 'test-runs', label: 'Test Runs', detail: 'Session results' },
  { page: 'timeline', label: 'Timeline', detail: 'Project chronology' },
  { page: 'config-compare', label: 'Configs', detail: 'Theoretical vs Real comparison' },
  { page: 'tvsd', label: 'TVSD', detail: 'Submission document & readiness' },
]

export default function AboutPage({ onNavigate }: Props) {
  const auth = useAuth()
  const [parts, setParts] = useState<Part[]>([])
  const [statuses, setStatuses] = useState<Map<string, SystemStatus>>(new Map())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.all([getParts(), getSystemStatuses()])
      .then(([p, s]) => {
        if (cancelled) return
        setParts(p)
        setStatuses(s)
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const active = parts.filter(p => p.status === 'Active')

  const deptCompletion = useMemo(() => {
    const map = new Map<string, number | null>()
    for (const deptKey of DEPARTMENTS) {
      const codes = DEPARTMENT_SYSTEM_CODES[deptKey] ?? []
      const reported = codes.filter(c => statuses.has(c))
      if (reported.length === 0) {
        map.set(deptKey, null)
      } else {
        const avg = reported.reduce((acc, c) => acc + statuses.get(c)!.completion, 0) / reported.length
        map.set(deptKey, Math.round(avg))
      }
    }
    return map
  }, [statuses])

  const me = auth.state === 'authorized' ? auth.profile : null

  return (
    <div className="max-w-full space-y-6">
      {/* Identity */}
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
            <h1 className="text-3xl font-semibold">ERTA Formula Student</h1>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-base-content/70">
            The single hub for the team. Build state, parts, department reports, and history all live
            in one place — no spreadsheets, no lost files, no guessing who did what.
          </p>
          {me && (
            <div className="mt-2 text-sm text-base-content/60">
              Signed in as <span className="font-mono">{me.username}</span> ·{' '}
              {departmentDisplay(me.department)}
            </div>
          )}
        </div>
      </div>

      {/* Live snapshot */}
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <div className="flex items-center gap-2 mb-2">
            <span className="eyebrow">Build snapshot</span>
            <div className="badge badge-success badge-outline badge-sm">Live</div>
          </div>
          <div className="stats shadow">
            <div className="stat">
              <div className="stat-title">Active parts</div>
              <div className="stat-value">{loading ? '—' : active.length}</div>
              <div className="stat-desc">On the car BOM</div>
            </div>
            <div className="stat">
              <div className="stat-title">Systems</div>
              <div className="stat-value">
                {loading ? '—' : new Set(active.map(p => p.system_code)).size}
              </div>
              <div className="stat-desc">Across the car</div>
            </div>
            <div className="stat">
              <div className="stat-title">Reports</div>
              <div className="stat-value">{loading ? '—' : statuses.size}</div>
              <div className="stat-desc">System completion</div>
            </div>
            <div className="stat">
              <div className="stat-title">Depts</div>
              <div className="stat-value">{DEPARTMENTS.length}</div>
              <div className="stat-desc">Team lanes</div>
            </div>
          </div>
        </div>
      </div>

      {/* Departments */}
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="card-title text-lg">Departments</h2>
            <span className="eyebrow">tap to open</span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DEPARTMENTS.map(deptKey => {
              const label = DEPARTMENT_LABELS[deptKey] ?? deptKey
              const codeCount = DEPARTMENT_SYSTEM_CODES[deptKey]?.length ?? 0
              const completion = deptCompletion.get(deptKey)
              return (
                <button
                  key={deptKey}
                  className="flex flex-col gap-2 rounded-box border border-base-300 bg-base-200/40 p-4 text-left transition-colors hover:bg-base-200"
                  onClick={() => onNavigate(deptKey)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{label}</span>
                    <span
                      className={
                        'badge badge-sm shrink-0 ' +
                        (completion == null ? 'badge-ghost' : completion >= 80 ? 'badge-success' : completion >= 30 ? 'badge-warning' : 'badge-error')
                      }
                    >
                      {completion == null ? (codeCount ? 'No report' : 'View only') : `${completion}%`}
                    </span>
                  </div>
                  <div className="text-xs text-base-content/60">
                    {codeCount > 0 ? `${codeCount} systems owned` : 'Read-only lane'}
                  </div>
                  {completion != null && (
                    <progress
                      className={
                        'progress ' +
                        (completion >= 80 ? 'progress-success' : completion >= 30 ? 'progress-warning' : 'progress-error')
                      }
                      value={completion}
                      max={100}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Jump to */}
      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg">Platform</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {HUBS.map(h => (
              <button
                key={h.page}
                className="flex items-center justify-between gap-3 rounded-box border border-base-300 px-4 py-3 text-left transition-colors hover:bg-base-200"
                onClick={() => onNavigate(h.page)}
              >
                <div>
                  <div className="text-sm font-medium">{h.label}</div>
                  <div className="text-xs text-base-content/50">{h.detail}</div>
                </div>
                <span className="text-base-content/40">→</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
