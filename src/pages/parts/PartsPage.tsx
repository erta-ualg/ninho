type PartsPageProps = {
  page: string
}

const partsContent: Record<string, { title: string; summary: string; items: string[] }> = {
  'parts-active': {
    title: 'Active Parts',
    summary: 'Parts currently in use on the car or in active development.',
    items: ['Installed on the car', 'Ready for assembly', 'Tracked with a live revision'],
  },
  'parts-pending': {
    title: 'Pending Review',
    summary: 'Parts waiting for approval before they can move into active use.',
    items: ['Needs design review', 'Needs owner approval', 'Can still change before release'],
  },
  'parts-retired': {
    title: 'Retired Parts',
    summary: 'Archived parts that are no longer used but remain in the history.',
    items: ['Kept for traceability', 'Linked to old configs', 'Useful for audits and comparisons'],
  },
}

export default function PartsPage({ page }: PartsPageProps) {
  const content = partsContent[page]

  if (!content) {
    return null
  }

  return (
    <div className="max-w-full space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-bold">{content.title}</h1>
        <div className="badge badge-outline badge-warning">Parts</div>
      </div>

      <p className="max-w-2xl text-base-content/70">{content.summary}</p>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg">Lifecycle notes</h2>
          <ul className="list-disc pl-5 text-sm text-base-content/70 space-y-2">
            {content.items.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}