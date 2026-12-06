import DepartmentPage from "./DepartmentPage";
import { DEPARTMENT_SYSTEM_CODES } from "../../lib/departments";

export default function ChassisAeroPage({
  onNavigate,
}: {
  onNavigate: (page: string) => void;
}) {
  return (
    <DepartmentPage
      title="Chassis / Aero"
      subtitle="Structural parts, suspension pickup points, body surfaces, and aero changes live here."
      pageKey="deps-cha6aero"
      systemCodes={DEPARTMENT_SYSTEM_CODES["deps-cha6aero"]}
      stats={[
        { label: "Open items", value: "18" },
        { label: "Active parts", value: "42" },
        { label: "Recent commits", value: "9" },
      ]}
      highlights={["Geometry updates", "CAD reviews", "Aero package changes"]}
      onNavigate={onNavigate}
    />
  );
}
