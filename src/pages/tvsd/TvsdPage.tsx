import { useCallback, useEffect, useMemo, useState } from 'react'
import { getTvsd, type FieldStatus, type TvsdDoc } from '../../lib/tvsd'
import { FORECAST_DISCIPLINES, TVSD_TEMPLATE, type TvsdField } from '../../lib/tvsdTemplate'
import { getBothConfigs, type CarConfig } from '../../lib/configs'
import {
  overallReadiness,
  sectionReadiness,
  staleRefs,
  tbdCount,
  unfinishedTargets,
} from '../../lib/tvsdReadiness'

function formatDate(d: Date): string {
  if (d.getTime() === 0) return ''
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function statusBadgeClass(status: FieldStatus): string {
  switch (status) {
    case 'done':
      return 'badge-success'
    case 'estimate':
      return 'badge-warning'
    case 'tbd':
      return 'badge-error'
    case 'na':
      return 'badge-neutral'
    case 'todo':
      return 'badge-ghost'
  }
}

function pct(ready: number, total: number): number {
  return total === 0 ? 0 : Math.round((ready / total) * 100)
}

export default function TvsdPage() {
  const [tvsd, setTvsd] = useState<TvsdDoc | null>(null)
  const [both, setBoth] = useState<{ theoretical: CarConfig; real: CarConfig } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  const load = useCallback((isCancelled?: () => boolean) => {
    setLoading(true)
    setError(null)
    Promise.all([getTvsd(), getBothConfigs()])
      .then(([doc, cfg]) => {
        if (isCancelled?.()) return
        setTvsd(doc)
        setBoth(cfg)
        setLoading(false)
      })
      .catch(err => {
        if (isCancelled?.()) return
        setError(err instanceof Error ? err.message : String(err))
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    let cancelled = false
    load(() => cancelled)
    return () => {
      cancelled = true
    }
  }, [load])

  const overall = useMemo(
    () =>
      tvsd ? overallReadiness(TVSD_TEMPLATE, tvsd.values, tvsd.targets, tvsd.forecast) : { ready: 0, total: 0 },
    [tvsd],
  )
  const sectionStats = useMemo(() => {
    if (!tvsd) return []
    return TVSD_TEMPLATE.map(section => ({
      section,
      ...sectionReadiness(section, tvsd.values, tvsd.targets, tvsd.forecast),
    }))
  }, [tvsd])
  const tbd = useMemo(() => (tvsd ? tbdCount(tvsd.values) : 0), [tvsd])
  const stale = useMemo(() => (tvsd && both ? staleRefs(tvsd.values, both) : []), [tvsd, both])
  const unfinished = useMemo(() => (tvsd ? unfinishedTargets(tvsd.targets) : 0), [tvsd])

  function liveValue(field: TvsdField, side: 'theoretical' | 'real'): string {
    if (!both || !field.refParamId) return ''
    return (both[side].values[field.refParamId]?.value ?? '').trim()
  }

  function isStale(field: TvsdField, side: 'theoretical' | 'real'): boolean {
    if (!tvsd) return false
    const docValue = (tvsd.values[field.id]?.value ?? '').trim()
    const live = liveValue(field, side)
    return Boolean(docValue && live && docValue !== live)
  }

  function renderRefChips(field: TvsdField) {
    if (field.kind !== 'config-ref' || !field.refParamId) return null
    return (
      <div className="mt-1 flex flex-wrap gap-2">
        {(['theoretical', 'real'] as const).map(side => {
          const live = liveValue(field, side)
          const staleSide = isStale(field, side)
          return (
            <span
              key={side}
              className={'badge badge-sm font-mono ' + (staleSide ? 'badge-warning' : 'badge-ghost')}
              title={staleSide ? 'Stale — config value changed' : `${side} config value`}
            >
              {side === 'theoretical' ? 'Theo' : 'Real'}: {live || '—'}
            </span>
          )
        })}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="max-w-full space-y-6">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">TVSD</h1>
          <div className="badge badge-outline badge-success">Technical Vehicle System Documentation</div>
        </div>
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
            <p className="text-sm text-base-content/70">Loading TVSD…</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !tvsd) {
    return (
      <div className="max-w-full space-y-6">
        <h1 className="text-3xl font-bold">TVSD</h1>
        <div className="alert alert-error">
          <span>Failed to load TVSD: {error}</span>
        </div>
      </div>
    )
  }

  const updatedByLine = tvsd.updatedBy
    ? `${tvsd.updatedBy}${formatDate(tvsd.updatedAt) ? ` · ${formatDate(tvsd.updatedAt)}` : ''}`
    : 'no updates yet'

  if (!editing) {
    return (
      <div className="max-w-full space-y-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{tvsd.name}</h1>
            <div className="badge badge-outline badge-success">TVSD</div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setEditing(true)}>
            Edit
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-sm text-base-content/70">
          <span>
            <span className="font-mono">Last update:</span> {updatedByLine}
          </span>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div>
                <div className="text-3xl font-bold">{pct(overall.ready, overall.total)}%</div>
                <div className="text-xs text-base-content/60">
                  {overall.ready}/{overall.total} fields ready
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {sectionStats.map(({ section, ready, total }) => (
                  <span key={section.id} className="badge badge-outline badge-neutral font-mono">
                    {section.label}: {pct(ready, total)}%
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {tbd > 0 && <span className="badge badge-error">{tbd} TBD</span>}
                {stale.length > 0 && <span className="badge badge-warning">{stale.length} stale</span>}
                {unfinished > 0 && <span className="badge badge-neutral">{unfinished} targets</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {TVSD_TEMPLATE.map(section => (
            <div key={section.id} className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body">
                <h2 className="card-title text-lg">{section.label}</h2>

                {section.id === 'forecast' ? (
                  <div className="overflow-x-auto mt-2">
                    <table className="table table-sm">
                      <thead>
                        <tr>
                          <th>Discipline</th>
                          <th>Last season</th>
                          <th>2026 forecast</th>
                          <th>Improvement</th>
                        </tr>
                      </thead>
                      <tbody>
                        {FORECAST_DISCIPLINES.map(discipline => {
                          const row = tvsd.forecast[discipline.id]
                          return (
                            <tr key={discipline.id}>
                              <td className="font-medium">{discipline.label}</td>
                              <td className="font-mono text-sm">
                                {row?.lastSeason || <span className="text-base-content/40">—</span>}
                              </td>
                              <td className="font-mono text-sm">
                                {row?.forecast || <span className="text-base-content/40">—</span>}
                              </td>
                              <td className="font-mono text-sm">
                                {row?.improvement || <span className="text-base-content/40">—</span>}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {section.subsections.map(sub => (
                      <div key={sub.id}>
                        {sub.label && <h3 className="text-sm font-semibold text-base-content/70">{sub.label}</h3>}
                        {section.id === 'targets' && (
                          <div className="mt-2 space-y-3">
                            {tvsd.targets.length === 0 ? (
                              <p className="text-sm text-base-content/60">No targets yet.</p>
                            ) : (
                              tvsd.targets.map(target => (
                                <div key={target.id} className="rounded-box border border-base-200 p-3">
                                  <div className="flex items-center gap-2">
                                    <span className="badge badge-ghost badge-sm font-mono">Prio {target.priority}</span>
                                    <span className="text-sm font-semibold">{target.title || '—'}</span>
                                  </div>
                                  {target.description && (
                                    <p className="mt-1 text-sm text-base-content/70">{target.description}</p>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        )}
                        <ul className="mt-2 divide-y divide-base-200">
                          {sub.fields.map(field => {
                            const entry = tvsd.values[field.id]
                            const value = entry?.value ?? ''
                            const status = entry?.status ?? 'todo'
                            const isNarrative = field.kind === 'narrative'
                            return (
                              <li key={field.id} className="flex items-start justify-between gap-4 py-2.5">
                                <div className="min-w-0">
                                  <div className="text-sm font-medium">{field.label}</div>
                                  {isNarrative ? (
                                    value ? (
                                      <p className="mt-0.5 whitespace-pre-wrap text-sm text-base-content/70">{value}</p>
                                    ) : (
                                      <p className="text-sm text-base-content/40">—</p>
                                    )
                                  ) : (
                                    <div className="font-mono text-sm text-base-content">
                                      {value ? value : <span className="text-base-content/40">—</span>}
                                    </div>
                                  )}
                                  {renderRefChips(field)}
                                </div>
                                <span className={'badge badge-sm ' + statusBadgeClass(status)}>{status}</span>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">{tvsd.name}</h1>
          <div className="badge badge-outline badge-success">TVSD</div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>
          Cancel
        </button>
      </div>
      <div className="alert alert-info">
        <span>Edit mode ships in the next task.</span>
      </div>
    </div>
  )
}
