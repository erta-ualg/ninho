import DepartmentPage from './DepartmentPage'

export default function PowTelecPage() {
  return (
    <DepartmentPage
      title="Powertrain / Electronics"
      subtitle="Powertrain, inverter, battery, wiring, and control electronics updates are grouped here."
      stats={[
        { label: 'Open items', value: '12' },
        { label: 'Active parts', value: '31' },
        { label: 'Recent commits', value: '6' },
      ]}
      highlights={['HV system', 'Firmware changes', 'Harness reviews']}
    />
  )
}