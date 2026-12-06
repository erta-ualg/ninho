import DepartmentPage from "./DepartmentPage";
import { DEPARTMENT_SYSTEM_CODES } from "../../lib/departments";

export default function PowTelecPage({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  return (
    <DepartmentPage
      title="Powertrain / Electronics"
      subtitle="Powertrain, inverter, battery, wiring, and control electronics updates are grouped here."
      pageKey="deps-powtelec"
      systemCodes={DEPARTMENT_SYSTEM_CODES["deps-powtelec"]}
      stats={[
        { label: "Open items", value: "12" },
        { label: "Active parts", value: "31" },
        { label: "Recent commits", value: "6" },
      ]}
      highlights={["HV system", "Firmware changes", "Harness reviews"]}
      onNavigate={onNavigate}
    />
  );
}
