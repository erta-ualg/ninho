type ConfigPageProps = {
  page: string
}

const configContent: Record<string, { title: string; summary: string; bullets: string[] }> = {
  'config-theoretical': {
    title: 'Theoretical Config',
    summary: 'Baseline setup used for design studies, simulations, and planned changes.',
    bullets: ['Used for simulation-first work', 'Tracks planned revisions', 'Serves as the comparison target for Real'],
  },
  'config-real': {
    title: 'Real Config',
    summary: 'Current build state on the car, including the latest approved hardware.',
    bullets: ['Represents the live car', 'Links to test runs and commits', 'Changes only after review'],
  },
}

export default function ConfigPage({ page }: ConfigPageProps) {
  const content = configContent[page]

  if (!content) {
    return null
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-bold">{content.title}</h1>
        <div className="badge badge-outline badge-success">Config</div>
      </div>

      <p className="max-w-2xl text-base-content/70">{content.summary}</p>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg">What it contains</h2>
          <ul className="list-disc pl-5 text-sm text-base-content/70 space-y-2">
            {content.bullets.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}