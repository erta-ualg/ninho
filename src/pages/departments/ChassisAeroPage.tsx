import DepartmentPage from './DepartmentPage'

export default function ChassisAeroPage() {
  return (
    <DepartmentPage
      title="Chassis / Aero"
      subtitle="Structural parts, suspension pickup points, body surfaces, and aero changes live here."
      stats={[
        { label: 'Open items', value: '18' },
        { label: 'Active parts', value: '42' },
        { label: 'Recent commits', value: '9' },
      ]}
      highlights={['Geometry updates', 'CAD reviews', 'Aero package changes']}
    />
  )
}