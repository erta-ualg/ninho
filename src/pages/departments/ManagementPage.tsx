import DepartmentPage from './DepartmentPage'

export default function ManagementPage() {
  return (
    <DepartmentPage
      title="Management"
      subtitle="Budgets, scheduling, compliance, and team operations sit in this lane."
      pageKey="deps-management"
      stats={[
        { label: 'Budget', value: '€0' },
        { label: 'Milestones', value: '4' },
        { label: 'Open risks', value: '2' },
      ]}
      highlights={['Budget tracking', 'Milestones', 'Compliance']}
    />
  )
}
