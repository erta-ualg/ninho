import { useEffect, useMemo, useState } from 'react'
import { getParts, type Part } from '../../lib/parts'
import { getSystemStatuses, type SystemStatus } from '../../lib/systemStatus'
import SystemCompletionCard from '../../components/SystemCompletionCard'

type HomePageProps = {
	onNavigate: (page: string) => void
}

export default function HomePage({ onNavigate }: HomePageProps) {
	const [parts, setParts] = useState<Part[]>([])
	const [statuses, setStatuses] = useState<Map<string, SystemStatus>>(new Map())
	const [loading, setLoading] = useState(true)

	useEffect(() => {
		let cancelled = false
		Promise.all([getParts(), getSystemStatuses()])
			.then(([partDocs, statusMap]) => {
				if (cancelled) return
				setParts(partDocs)
				setStatuses(statusMap)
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
	const decommissioned = parts.length - active.length
	const systems = useMemo(() => {
		const map = new Map<string, string>()
		for (const p of active) {
			if (p.system_code && !map.has(p.system_code)) {
				map.set(p.system_code, p.system || p.system_code)
			}
		}
		return [...map.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([code, label]) => ({ code, label }))
	}, [active])

	const madeCount = active.filter(p => p.makebuy === 'm').length
	const buyCount = active.length - madeCount
	const costed = active.filter(p => p.cost_eur > 0).length
	const costedPct = active.length === 0 ? 0 : Math.round((costed / active.length) * 100)
	const unPriced = active.filter(p => p.cost_eur <= 0).length
	const unreported = systems.filter(s => !statuses.has(s.code)).length
	const totalCost = active.reduce((acc, p) => acc + p.cost_eur_total, 0)

	const actions = [
		{
			label: 'Systems awaiting a completion report',
			detail: unreported > 0 ? `${unreported} of ${systems.length} have no report yet` : 'All systems reported',
			page: 'car',
			state: unreported > 0 ? 'warn' : 'ok',
		},
		{
			label: 'Parts without a unit cost',
			detail: `${unPriced} lines still need pricing`,
			page: 'parts-active',
			state: unPriced > 0 ? 'warn' : 'ok',
		},
		{
			label: 'Decommissioned parts',
			detail: decommissioned > 0 ? `${decommissioned} no longer active` : 'Nothing decommissioned',
			page: 'parts-retired',
			state: decommissioned > 0 ? 'warn' : 'ok',
		},
	]

	const shortcuts = [
		{ label: 'Car overview', detail: 'Live build state', page: 'car' },
		{ label: 'Parts BOM', detail: 'Full bill of materials', page: 'parts-active' },
		{ label: 'Dynamics', detail: 'Suspension · Steering · Brakes · Wheels', page: 'deps-dynamics' },
		{ label: 'Chassis / Aero', detail: 'Frame · Safety', page: 'deps-cha6aero' },
		{ label: 'PowT / Elec', detail: 'Electronics · LV · Drivetrain', page: 'deps-powtelec' },
	]

	return (
		<div className="max-w-full space-y-6">
			<div>
				<div className="flex items-center gap-3">
					<div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
					<h1 className="text-4xl font-semibold">ERTA Build Console</h1>
				</div>
				<p className="text-sm italic text-base-content/50">Live build state — what's specified, reported, and still to do.</p>
			</div>

			{/* Headline stats + contribution grid */}
			<div className="card bg-base-100 border border-base-300 rounded-box">
				<div className="card-body">
					<div className="flex flex-wrap items-start justify-between gap-6">
						<div className="flex-1 min-w-[280px]">
							<div className="flex items-center gap-2 mb-3">
								<span className="eyebrow">Build snapshot</span>
								<div className="badge badge-success badge-outline badge-sm">Live</div>
							</div>
							<div className="stats shadow">
								<div className="stat">
									<div className="stat-title">Parts</div>
									<div className="stat-value">{loading ? '—' : active.length}</div>
									<div className="stat-desc">Active BOM lines</div>
								</div>
								<div className="stat">
									<div className="stat-title">Systems</div>
									<div className="stat-value">{loading ? '—' : systems.length}</div>
									<div className="stat-desc">Across the car</div>
								</div>
								<div className="stat">
									<div className="stat-title">Est. cost</div>
									<div className="stat-value">{loading ? '—' : '€' + totalCost.toFixed(0)}</div>
									<div className="stat-desc">BOM total</div>
								</div>
								<div className="stat">
									<div className="stat-title">Make / Buy</div>
									<div className="stat-value">{loading ? '—' : madeCount + ' / ' + buyCount}</div>
									<div className="stat-desc">In-house vs purchased</div>
								</div>
								<div className="stat">
									<div className="stat-title">Costed</div>
									<div className="stat-value">{loading ? '—' : costedPct + '%'}</div>
									<div className="stat-desc">Lines with unit cost</div>
								</div>
							</div>
						</div>

						<div className="shrink-0">
							<div className="flex items-center justify-end gap-2 mb-3">
								<span className="eyebrow">Commit activity · 30 days</span>
							</div>
							<GitTree />
						</div>
					</div>
				</div>
			</div>

			<div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
				{/* Completion strip */}
				<SystemCompletionCard
					systems={systems}
					statuses={statuses}
					readOnly
				/>

				{/* Action items + shortcuts */}
				<div className="space-y-6">
					<div className="card bg-base-100 border border-base-300 rounded-box">
						<div className="card-body">
							<h2 className="card-title text-lg">Needs attention</h2>
							<ul className="mt-3 space-y-2">
								{actions.map(a => (
									<li key={a.label}>
										<button
											className="flex w-full items-center justify-between gap-3 rounded-box border border-base-300 bg-base-200/40 p-3 text-left transition-colors hover:bg-base-200"
											onClick={() => onNavigate(a.page)}
										>
											<div>
												<div className="text-sm font-medium">{a.label}</div>
												<div className="text-xs text-base-content/60">{a.detail}</div>
											</div>
											<span
												className={
													'badge badge-sm shrink-0 ' +
													(a.state === 'ok' ? 'badge-success' : 'badge-warning')
												}
											>
												{a.state === 'ok' ? 'OK' : 'Action'}
											</span>
										</button>
									</li>
								))}
							</ul>
						</div>
					</div>

					<div className="card bg-base-100 border border-base-300 rounded-box">
						<div className="card-body">
							<h2 className="card-title text-lg">Jump to</h2>
							<div className="mt-3 grid grid-cols-1 gap-2">
								{shortcuts.map(s => (
									<button
										key={s.page}
										className="flex items-center justify-between rounded-box border border-base-300 px-3 py-2 text-left transition-colors hover:bg-base-200"
										onClick={() => onNavigate(s.page)}
									>
										<span className="text-sm font-medium">{s.label}</span>
										<span className="text-xs text-base-content/50">{s.detail}</span>
									</button>
								))}
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}

const levels = ['bg-base-300', 'bg-primary/15', 'bg-primary/35', 'bg-primary/60', 'bg-primary']

const departments = ['Suspension', 'Brakes', 'Powertrain', 'Electronics', 'Cooling', 'Bodywork']

const commitData = [
	[0, 0, 2, 3, 5, 1, 0, 0, 4, 6, 2, 1, 0, 3, 4, 2, 0, 0, 1, 5, 3, 2, 0, 0, 4, 6, 2, 1, 0, 3],
	[1, 2, 0, 0, 3, 4, 2, 1, 0, 0, 5, 3, 2, 0, 0, 1, 4, 2, 0, 0, 3, 5, 1, 0, 0, 2, 4, 3, 1, 0],
	[0, 0, 1, 2, 0, 0, 3, 4, 2, 1, 0, 0, 5, 3, 2, 0, 0, 1, 4, 2, 0, 0, 3, 5, 1, 0, 0, 2, 4, 3],
	[3, 4, 2, 1, 0, 0, 5, 3, 2, 0, 0, 1, 4, 2, 0, 0, 3, 5, 1, 0, 0, 2, 4, 3, 0, 0, 1, 2, 0, 0],
	[0, 0, 0, 1, 2, 0, 0, 0, 3, 4, 2, 1, 0, 0, 0, 5, 3, 2, 0, 0, 0, 1, 4, 2, 0, 0, 0, 3, 5, 1],
	[2, 1, 0, 0, 0, 3, 4, 2, 0, 0, 0, 5, 3, 2, 1, 0, 0, 0, 4, 2, 0, 0, 0, 3, 5, 2, 1, 0, 0, 0],
]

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
