import DepartmentPage from "./DepartmentPage";
import { DEPARTMENT_SYSTEM_CODES } from "../../lib/departments";

export default function DynamicsPage({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  return (
    <DepartmentPage
      title="Vehicle Dynamics"
      subtitle="Vehicle behavior, simulation results, testing feedback, and setup changes belong here."
      pageKey="deps-dynamics"
      systemCodes={DEPARTMENT_SYSTEM_CODES["deps-dynamics"]}
      stats={[
        { label: "Open items", value: "10" },
        { label: "Active parts", value: "24" },
        { label: "Recent commits", value: "5" },
      ]}
      highlights={["Lap analysis", "Simulation notes", "Setup tuning"]}
      onNavigate={onNavigate}
    />
  );
}
