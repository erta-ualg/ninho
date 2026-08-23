import { useEffect, useMemo, useRef, useState } from 'react'
import { getScratchpad, saveScratchpad } from '../../lib/scratchpad'
import { getSoftwareReports, SOFTWARE_AREAS, type SoftwareReport } from '../../lib/softwareReports'
import { canWriteSoftware } from '../../lib/auth'
import { useAuth } from '../../lib/authContext'
import SoftwareReportsCard from '../../components/SoftwareReportsCard'
import TasksCard from '../../components/TasksCard'

const PAGE_KEY = 'deps-software'

export default function SoftwarePage() {
  const auth = useAuth()
  const canEdit = auth.state === 'authorized' && canWriteSoftware(auth.profile.department)
  const username = auth.state === 'authorized' ? auth.profile.username : ''
  const [scratchpad, setScratchpad] = useState('')
  const [scratchpadLoaded, setScratchpadLoaded] = useState(false)
  const [scratchpadState, setScratchpadState] = useState<'idle' | 'waiting' | 'saved'>('idle')
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [reports, setReports] = useState<Map<string, SoftwareReport>>(new Map())
  const [loadingReports, setLoadingReports] = useState(true)

  useEffect(() => {
    let cancelled = false
    getScratchpad(PAGE_KEY)
      .then(text => {
        if (cancelled) return
        setScratchpad(text)
        setScratchpadLoaded(true)
      })
      .catch(() => {
        if (cancelled) return
        setScratchpadLoaded(true)
      })
    return () => { cancelled = true }
  }, [])

  function handleScratchpadChange(value: string) {
    setScratchpad(value)
    if (!scratchpadLoaded) return
    setScratchpadState('waiting')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      try {
        await saveScratchpad(PAGE_KEY, value)
        setScratchpadState('saved')
      } catch {
        setScratchpadState('idle')
      }
    }, 1200)
  }

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getSoftwareReports()
      .then(map => {
        if (cancelled) return
        setReports(map)
        setLoadingReports(false)
      })
      .catch(() => {
        if (cancelled) return
        setLoadingReports(false)
      })
    return () => { cancelled = true }
  }, [])

  const avgCompletion = useMemo(() => {
    const vals = SOFTWARE_AREAS.map(a => reports.get(a.code)).filter(Boolean) as SoftwareReport[]
    if (vals.length === 0) return null
    return Math.round(vals.reduce((acc, r) => acc + r.completion, 0) / vals.length)
  }, [reports])

  const reportedCount = SOFTWARE_AREAS.filter(a => reports.has(a.code)).length

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-3xl font-semibold">Software & IT</h1>
        <div className="badge badge-outline badge-info">Department</div>
        <span className="text-sm text-base-content/60">Dashboards, data tools, telemetry pipelines, and automation work sit in this lane.</span>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        {/* Main column */}
        <div className="space-y-6 min-w-0">
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <div className="flex items-center gap-2">
                <span className="eyebrow">Overview</span>
                <div className="badge badge-success badge-outline badge-sm">Live</div>
              </div>
              <div className="mt-3 stats shadow">
                <div className="stat">
                  <div className="stat-title">Tracks</div>
                  <div className="stat-value">{SOFTWARE_AREAS.length}</div>
                  <div className="stat-desc">Electronics / Telemetry / Software</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Reported</div>
                  <div className="stat-value">{loadingReports ? '—' : reportedCount}</div>
                  <div className="stat-desc">of {SOFTWARE_AREAS.length} tracks</div>
                </div>
                <div className="stat">
                  <div className="stat-title">Avg completion</div>
                  <div className="stat-value text-primary">{loadingReports ? '—' : avgCompletion != null ? `${avgCompletion}%` : '—'}</div>
                  <div className="stat-desc">Across reported tracks</div>
                </div>
              </div>
            </div>
          </div>

          {loadingReports ? (
            <div className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body">
                <span className="loading loading-spinner loading-md" />
                <p className="text-sm text-base-content/70">Loading reports…</p>
              </div>
            </div>
          ) : (
            <SoftwareReportsCard
              reports={reports}
              readOnly={!canEdit}
              onSaved={(code, next) => setReports(prev => new Map(prev).set(code, next))}
            />
          )}
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body p-4">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="eyebrow">Scratchpad</span>
                <span className="text-[11px] font-mono text-base-content/40">
                  {scratchpadState === 'waiting' ? 'Waiting…' : scratchpadState === 'saved' ? 'Saved' : 'Auto-saves'}
                </span>
              </div>
              <textarea
                className="textarea h-28 w-full resize-none"
                placeholder="Capture notes, decisions, and follow-ups..."
                value={scratchpad}
                onChange={e => handleScratchpadChange(e.target.value)}
              />
              <div className="label">Shared with the team</div>
            </div>
          </div>

          <TasksCard department={PAGE_KEY} canManage={canEdit} username={username} />

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Current focus</h2>
              <ul className="mt-2 list-disc pl-5 text-sm text-base-content/70 space-y-1.5">
                <li>UI work</li>
                <li>Data tooling</li>
                <li>Automation scripts</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
