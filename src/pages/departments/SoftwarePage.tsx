import DepartmentPage from './DepartmentPage'

export default function SoftwarePage() {
  return (
    <DepartmentPage
      title="Software & IT"
      subtitle="Dashboards, data tools, telemetry pipelines, and automation work sit in this lane."
      stats={[
        { label: 'Open items', value: '7' },
        { label: 'Active parts', value: '15' },
        { label: 'Recent commits', value: '4' },
      ]}
      highlights={['UI work', 'Data tooling', 'Automation scripts']}
    />
  )
}