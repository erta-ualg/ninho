import { useCallback, useEffect, useMemo, useState } from 'react'
import { getParts, type Part } from '../../lib/parts'
import { getLatestCommit } from '../../lib/testRuns'
import {
  CONFIG_NAMES,
  getBothConfigs,
  type CarConfig,
  type ConfigSlug,
} from '../../lib/configs'
import { CONFIG_TEMPLATE, type ConfigParamDef } from '../../lib/configTemplate'
import { formatSigned, numericDelta, zeroDelta } from '../../lib/configDelta'

type ConfigPageProps = {
  page: string
}

function SlugOf(page: string): ConfigSlug {
  return page === 'config-real' ? 'real' : 'theoretical'
}

function formatDate(d: Date): string {
  if (d.getTime() === 0) return ''
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function ConfigPage({ page }: ConfigPageProps) {
  const slug = SlugOf(page)
  const ownName = CONFIG_NAMES[slug]
  const otherName = CONFIG_NAMES[slug === 'real' ? 'theoretical' : 'real']

  const [config, setConfig] = useState<CarConfig | null>(null)
  const [other, setOther] = useState<CarConfig | null>(null)
  const [parts, setParts] = useState<Part[]>([])
  const [latestCommit, setLatestCommit] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    Promise.all([getBothConfigs(), getParts(), getLatestCommit(ownName)])
      .then(([both, partList, commit]) => {
        setConfig(both[slug])
        setOther(both[slug === 'real' ? 'theoretical' : 'real'])
        setParts(partList)
        setLatestCommit(commit)
        setLoading(false)
      })
      .catch(err => {
        setError(err instanceof Error ? err.message : String(err))
        setLoading(false)
      })
  }, [slug, ownName])

  useEffect(() => {
    load()
  }, [load])

  const partById = useMemo(() => new Map(parts.map(p => [p.id, p])), [parts])
  const installedParts = useMemo(
    () => (config?.parts ?? []).map(id => partById.get(id)).filter((p): p is Part => Boolean(p)),
    [config, partById],
  )

  function inlineDelta(param: ConfigParamDef): string | null {
    if (!config || !other) return null
    const mine = config.values[param.id]?.value ?? ''
    const theirs = other.values[param.id]?.value ?? ''
    const d = numericDelta(mine, theirs)
    if (!d || zeroDelta(d)) return null
    const unit = param.unit ? ` ${param.unit}` : ''
    return `${formatSigned(d.abs)}${unit} vs ${otherName}`
  }

  if (loading) {
    return (
      <div className="max-w-full space-y-6">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">{ownName}</h1>
          <div className="badge badge-outline badge-success">Config</div>
        </div>
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <span className="loading loading-spinner loading-md" />
            <p className="text-sm text-base-content/70">Loading {ownName} config…</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !config) {
    return (
      <div className="max-w-full space-y-6">
        <h1 className="text-3xl font-bold">{ownName}</h1>
        <div className="alert alert-error">
          <span>Failed to load config: {error}</span>
        </div>
      </div>
    )
  }

  const updatedByLine = config.updatedBy
    ? `${config.updatedBy}${formatDate(config.updatedAt) ? ` · ${formatDate(config.updatedAt)}` : ''}`
    : 'no updates yet'

  if (!editing) {
    return (
      <div className="max-w-full space-y-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{config.name}</h1>
            <div className="badge badge-outline badge-success">Config</div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setEditing(true)}>
            Edit
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-sm text-base-content/70">
          <span>
            <span className="font-mono">Last update:</span> {updatedByLine}
          </span>
          <span className="badge badge-outline badge-neutral font-mono">
            Latest commit {latestCommit ? latestCommit.slice(0, 7) : '—'}
          </span>
        </div>

        <div className="space-y-6">
          {CONFIG_TEMPLATE.map(section => (
            <div key={section.id} className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body">
                <div className="flex items-center gap-2">
                  <h2 className="card-title text-lg">{section.title}</h2>
                  {section.systemCode && (
                    <span className="badge badge-ghost badge-sm font-mono">{section.systemCode}</span>
                  )}
                </div>
                <ul className="mt-2 divide-y divide-base-200">
                  {section.params.map(param => {
                    const entry = config.values[param.id]
                    const value = entry?.value ?? ''
                    const note = entry?.note ?? ''
                    const delta = inlineDelta(param)
                    return (
                      <li key={param.id} className="flex items-start justify-between gap-4 py-2.5">
                        <div className="min-w-0">
                          <div className="text-sm font-medium">{param.name}</div>
                          {note && (
                            <div className="mt-0.5 text-xs text-base-content/50">{note}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-right">
                          {delta && <span className="badge badge-outline badge-neutral font-mono">{delta}</span>}
                          <div className="font-mono text-sm text-base-content">
                            {value ? value : <span className="text-base-content/40">—</span>}
                            {value && param.unit ? <span className="ml-1 text-base-content/50">{param.unit}</span> : null}
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          ))}

          {config.extras.length > 0 && (
            <div className="card bg-base-100 border border-base-300 rounded-box">
              <div className="card-body">
                <h2 className="card-title text-lg">Additional specs</h2>
                <ul className="mt-2 divide-y divide-base-200">
                  {config.extras.map(extra => (
                    <li key={extra.id} className="flex items-start justify-between gap-4 py-2.5">
                      <div className="min-w-0">
                        <div className="text-sm font-medium">{extra.name}</div>
                        {extra.note && (
                          <div className="mt-0.5 text-xs text-base-content/50">{extra.note}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-right">
                        <div className="font-mono text-sm text-base-content">
                          {extra.value ? extra.value : <span className="text-base-content/40">—</span>}
                          {extra.value && extra.unit ? (
                            <span className="ml-1 text-base-content/50">{extra.unit}</span>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">
                Installed parts
                <span className="badge badge-outline badge-neutral badge-sm">{installedParts.length}</span>
              </h2>
              {installedParts.length === 0 ? (
                <p className="text-sm text-base-content/60">No installed parts yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-base-200">
                  {installedParts.map(part => (
                    <li key={part.id} className="flex items-center justify-between gap-4 py-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="badge badge-ghost badge-xs font-mono">{part.system_code}</span>
                          <span className="text-sm font-medium">{part.displayName}</span>
                        </div>
                        <div className="font-mono text-[11px] text-base-content/50">{part.id}</div>
                      </div>
                      <div className="font-mono text-sm text-base-content/70">×{part.qty_per_car}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="card bg-base-100 border border-base-300 rounded-box">
            <div className="card-body">
              <h2 className="card-title text-lg">Notes</h2>
              {config.notes ? (
                <p className="whitespace-pre-wrap text-sm text-base-content/70">{config.notes}</p>
              ) : (
                <p className="text-sm text-base-content/60">No notes yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Edit mode is added in Task 6 — placeholder return for now.
  return (
    <div className="max-w-full space-y-6">
      <h1 className="text-3xl font-bold">{config.name}</h1>
      <p className="text-sm text-base-content/60">Editing coming next.</p>
    </div>
  )
}
