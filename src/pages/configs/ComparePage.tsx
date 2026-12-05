import { useEffect, useState } from "react";
import { CONFIG_TEMPLATE } from "../../lib/configTemplate";
import {
  CONFIG_NAMES,
  getBothConfigs,
  type CarConfig,
} from "../../lib/configs";
import { getLatestCommit } from "../../lib/testRuns";
import {
  deltaBadgeClass,
  formatSigned,
  numericDelta,
  zeroDelta,
} from "../../lib/configDelta";

function nameKey(name: string): string {
  return name.trim().toLowerCase();
}

function DeltaCell({
  theoText,
  realText,
  unit,
}: {
  theoText: string;
  realText: string;
  unit: string;
}) {
  const d = numericDelta(theoText, realText);
  if (!d) return <span className="text-base-content/40">—</span>;
  if (zeroDelta(d))
    return (
      <span className="badge badge-outline badge-success font-mono">0</span>
    );
  const base = `${formatSigned(d.abs)}${unit ? ` ${unit}` : ""}`;
  const pct = ` (${formatSigned(d.pct)}%)`;
  return (
    <span className={`badge badge-outline ${deltaBadgeClass(d)} font-mono`}>
      {base}
      {pct}
    </span>
  );
}

function ValueCell({ text }: { text: string }) {
  return text ? (
    <span className="font-mono text-sm">{text}</span>
  ) : (
    <span className="text-base-content/40">—</span>
  );
}

export default function ComparePage() {
  const [theo, setTheo] = useState<CarConfig | null>(null);
  const [real, setReal] = useState<CarConfig | null>(null);
  const [commits, setCommits] = useState<{ theoretical: string; real: string }>(
    {
      theoretical: "",
      real: "",
    },
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getBothConfigs(),
      getLatestCommit(CONFIG_NAMES.theoretical),
      getLatestCommit(CONFIG_NAMES.real),
    ])
      .then(([both, theoCommit, realCommit]) => {
        if (cancelled) return;
        setTheo(both.theoretical);
        setReal(both.real);
        setCommits({ theoretical: theoCommit, real: realCommit });
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-full space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Theoretical vs Real</h1>
          <p className="text-sm italic text-base-content/50">
            Side-by-side config comparison.
          </p>
        </div>
        <p className="text-sm text-base-content/70">Loading comparison…</p>
      </div>
    );
  }

  if (error || !theo || !real) {
    return (
      <div className="max-w-full space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Theoretical vs Real</h1>
          <p className="text-sm italic text-base-content/50">
            Side-by-side config comparison.
          </p>
        </div>
        <div className="alert alert-error">
          <span>Failed to load configs: {error}</span>
        </div>
      </div>
    );
  }

  const extras = [
    ...theo.extras
      .filter(
        (e) => !real.extras.some((r) => nameKey(r.name) === nameKey(e.name)),
      )
      .map((e) => ({ ...e, side: "theoretical" as const })),
    ...real.extras
      .filter(
        (e) => !theo.extras.some((t) => nameKey(t.name) === nameKey(e.name)),
      )
      .map((e) => ({ ...e, side: "real" as const })),
  ];

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-bold">Theoretical vs Real</h1>
            <p className="text-sm italic text-base-content/50">
              Side-by-side config comparison.
            </p>
          </div>
          <div className="badge badge-outline badge-info">Compare</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-sm text-base-content/70">
        <span className="badge badge-outline badge-neutral font-mono">
          {CONFIG_NAMES.theoretical} commit{" "}
          {commits.theoretical ? commits.theoretical.slice(0, 7) : "—"}
        </span>
        <span className="badge badge-outline badge-neutral font-mono">
          {CONFIG_NAMES.real} commit{" "}
          {commits.real ? commits.real.slice(0, 7) : "—"}
        </span>
      </div>

      <div className="space-y-6">
        {CONFIG_TEMPLATE.map((section) => (
          <div
            key={section.id}
            className="card bg-base-100 border border-base-300 rounded-box"
          >
            <div className="card-body">
              <div className="flex items-center gap-2">
                <h2 className="card-title text-lg">{section.title}</h2>
                {section.systemCode && (
                  <span className="badge badge-ghost badge-sm font-mono">
                    {section.systemCode}
                  </span>
                )}
              </div>
              <div className="mt-2 overflow-x-auto">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th className="w-1/4 min-w-[160px]">Param</th>
                      <th className="w-14">Unit</th>
                      <th>{CONFIG_NAMES.theoretical}</th>
                      <th>{CONFIG_NAMES.real}</th>
                      <th className="w-40">Δ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {section.params.map((param) => (
                      <tr key={param.id}>
                        <td className="text-sm font-medium">{param.name}</td>
                        <td className="text-xs text-base-content/50">
                          {param.unit || "—"}
                        </td>
                        <td>
                          <ValueCell
                            text={theo.values[param.id]?.value ?? ""}
                          />
                        </td>
                        <td>
                          <ValueCell
                            text={real.values[param.id]?.value ?? ""}
                          />
                        </td>
                        <td className="text-right">
                          <DeltaCell
                            theoText={theo.values[param.id]?.value ?? ""}
                            realText={real.values[param.id]?.value ?? ""}
                            unit={param.unit}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body">
            <h2 className="card-title text-lg">Additional (one side only)</h2>
            {extras.length === 0 ? (
              <p className="text-sm text-base-content/60">
                No config-specific lines.
              </p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th className="w-1/4 min-w-[160px]">Param</th>
                      <th className="w-14">Unit</th>
                      <th>{CONFIG_NAMES.theoretical}</th>
                      <th>{CONFIG_NAMES.real}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {extras.map((extra) => (
                      <tr key={`${extra.side}-${extra.id}`}>
                        <td className="text-sm font-medium">{extra.name}</td>
                        <td className="text-xs text-base-content/50">
                          {extra.unit || "—"}
                        </td>
                        <td>
                          <ValueCell
                            text={
                              extra.side === "theoretical" ? extra.value : ""
                            }
                          />
                        </td>
                        <td>
                          <ValueCell
                            text={extra.side === "real" ? extra.value : ""}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
