function AboutPage() {
  return (
    <div className="max-w-full space-y-8">

      <div className="card bg-base-100 border border-base-300 rounded-box relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-info/5 pointer-events-none" />
        <div className="card-body relative">
          <div className="badge badge-outline badge-info mb-2">FS PT - Engineering Design</div>
          <h1 className="text-3xl font-bold mb-2">Git for Hardware</h1>
          <p className="text-base-content/70 max-w-2xl text-sm leading-relaxed">
            A version-controlled engineering documentation system built for Formula Student.
            Every part revision, car configuration, and test session is tracked with the same
            rigor that software teams apply to source code - creating a complete, auditable
            history of every engineering decision.
          </p>

          <div className="stats shadow bg-base-200 mt-4">
            <div className="stat">
              <div className="stat-title">Tracked Parts</div>
              <div className="stat-value">147</div>
              <div className="stat-desc">CAD → track → retired</div>
            </div>
            <div className="stat">
              <div className="stat-title">Design Revisions</div>
              <div className="stat-value">342</div>
              <div className="stat-desc">across 6 departments</div>
            </div>
            <div className="stat">
              <div className="stat-title">Test Runs</div>
              <div className="stat-value">24</div>
              <div className="stat-desc">with telemetry snapshots</div>
            </div>
            <div className="stat">
              <div className="stat-title">Car Configs</div>
              <div className="stat-value">3</div>
              <div className="stat-desc">versioned and diffable</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg mb-1">The Problem It Solves</h2>
          <p className="text-sm text-base-content/70 mb-4">
            Engineering documentation is usually a mess. Spreadsheets get lost, CAD files
            multiply without labels, and nobody remembers who approved that last-minute
            bracket change. This system treats hardware design like software development -
            with branches, commits, diffs, and a complete provenance trail.
          </p>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-base-200 rounded-box p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="size-2 rounded-full bg-info" />
                <span className="text-sm font-semibold">Full Design Traceability</span>
              </div>
              <p className="text-xs text-base-content/70 leading-relaxed">
                Every change is logged with a commit hash, author, timestamp, and rationale.
                Any component can be traced from initial concept through simulation, testing,
                and final assembly - nothing falls through the cracks.
              </p>
            </div>
            <div className="bg-base-200 rounded-box p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="size-2 rounded-full bg-success" />
                <span className="text-sm font-semibold">Immutable Configuration Control</span>
              </div>
              <p className="text-xs text-base-content/70 leading-relaxed">
                Car configurations are versioned like software branches. Theoretical and Real
                each exist as distinct, comparable snapshots. Roll back, diff, or merge setups
                with full confidence in what you're working with.
              </p>
            </div>
            <div className="bg-base-200 rounded-box p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="size-2 rounded-full bg-warning" />
                <span className="text-sm font-semibold">Reproducible Testing</span>
              </div>
              <p className="text-xs text-base-content/70 leading-relaxed">
                Every test run links the exact car configuration, telemetry data, and
                environmental conditions. If a result needs to be revisited, the full context
                - config commit, max values, weather, driver notes - is one click away.
              </p>
            </div>
            <div className="bg-base-200 rounded-box p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="size-2 rounded-full bg-error" />
                <span className="text-sm font-semibold">Structured Part Lifecycle</span>
              </div>
              <p className="text-xs text-base-content/70 leading-relaxed">
                Parts move through defined states - registration, active, pending review,
                retired - each transition timestamped and attributed. The system provides
                a complete cradle-to-grave record for every component on the car.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg mb-4">How It Works</h2>
          <ul className="steps steps-vertical lg:steps-horizontal w-full">
            <li className="step step-success">
              <span className="text-xs font-semibold">CAD Design</span>
              <span className="text-[9px] text-base-content/50">Register part, assign revision</span>
            </li>
            <li className="step step-success">
              <span className="text-xs font-semibold">Simulation</span>
              <span className="text-[9px] text-base-content/50">FEA, CFD, multibody results</span>
            </li>
            <li className="step step-success">
              <span className="text-xs font-semibold">Manufacturing</span>
              <span className="text-[9px] text-base-content/50">Fab status, BOM tracking</span>
            </li>
            <li className="step step-success">
              <span className="text-xs font-semibold">Assembly</span>
              <span className="text-[9px] text-base-content/50">Commit car configuration</span>
            </li>
            <li className="step step-success">
              <span className="text-xs font-semibold">Test</span>
              <span className="text-[9px] text-base-content/50">Telemetry, validate, iterate</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg mb-4">Capabilities</h2>

          <div className="space-y-3">
            <div className="collapse collapse-arrow bg-base-200 rounded-box">
              <input type="checkbox" defaultChecked />
              <div className="collapse-title text-sm font-medium">Versioned Car Configurations</div>
              <div className="collapse-content text-xs text-base-content/70">
                Each car configuration is a complete, versioned snapshot with a full diff history.
                Inspect exactly what changed between Theoretical and Real, who approved each change,
                and what rationale justified it. Branch configurations for experimental setups
                without risking the mainline build.
              </div>
            </div>
            <div className="collapse collapse-arrow bg-base-200 rounded-box">
              <input type="checkbox" />
              <div className="collapse-title text-sm font-medium">Department-Owned Commit History</div>
              <div className="collapse-content text-xs text-base-content/70">
                Suspension, Brakes, Powertrain, Electronics, Cooling, and Bodywork each maintain
                their own commit stream within the unified vehicle history. Department leads own
                their changes; the system integrates everything into a single timeline.
              </div>
            </div>
            <div className="collapse collapse-arrow bg-base-200 rounded-box">
              <input type="checkbox" />
              <div className="collapse-title text-sm font-medium">Test-to-Config Binding</div>
              <div className="collapse-content text-xs text-base-content/70">
                Every test session is cryptographically bound to the car configuration it was run on.
                Telemetry files, peak-value summaries, weather data, and driver notes are preserved
                alongside the exact commit hash. No ambiguity about what was tested or under what conditions.
              </div>
            </div>
            <div className="collapse collapse-arrow bg-base-200 rounded-box">
              <input type="checkbox" />
              <div className="collapse-title text-sm font-medium">Operational Status Tracking</div>
              <div className="collapse-content text-xs text-base-content/70">
                The five-stage operational ticker (Stripped → Wrenching → Systems Check → Track Ready → Busted)
                provides instant visibility into the car's current state. Integrated with the commit log
                so every status transition is accompanied by its corresponding engineering change.
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg mb-3">Why This Works</h2>
          <div className="flex flex-wrap gap-2">
            <div className="badge badge-outline badge-info gap-1">
              <span className="size-1.5 rounded-full bg-info" />
              Provenance for every part
            </div>
            <div className="badge badge-outline badge-success gap-1">
              <span className="size-1.5 rounded-full bg-success" />
              Configurations you can diff
            </div>
            <div className="badge badge-outline badge-warning gap-1">
              <span className="size-1.5 rounded-full bg-warning" />
              Tests bound to exact setups
            </div>
            <div className="badge badge-outline gap-1">
              <span className="size-1.5 rounded-full bg-base-content/30" />
              Lifecycles that don't lie
            </div>
            <div className="badge badge-outline gap-1">
              <span className="size-1.5 rounded-full bg-base-content/30" />
              Status at a glance
            </div>
            <div className="badge badge-outline gap-1">
              <span className="size-1.5 rounded-full bg-base-content/30" />
              Department-level accountability
            </div>
          </div>
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <div className="flex items-center gap-3">
            <div className="size-3 rounded-full bg-base-content" />
            <div>
              <span className="text-sm font-semibold">ERTA Formula Student</span>
              <p className="text-xs text-base-content/50">Git for Hardware - Engineering Documentation System</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AboutPage
