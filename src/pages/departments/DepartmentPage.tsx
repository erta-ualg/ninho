type DepartmentPageProps = {
  title: string
  subtitle: string
  stats: Array<{ label: string; value: string }>
  highlights: string[]
}

export default function DepartmentPage({ title, subtitle, stats, highlights }: DepartmentPageProps) {
  return (
    <div className="max-w-full space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-bold">{title}</h1>
        <div className="badge badge-outline badge-info">Department</div>
      </div>

      <p className="max-w-2xl text-base-content/70">{subtitle}</p>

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

      <div className="stats shadow">
        {stats.map(stat => (
          <div key={stat.label} className="stat">
            <div className="stat-title">{stat.label}</div>
            <div className="stat-value text-2xl">{stat.value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}