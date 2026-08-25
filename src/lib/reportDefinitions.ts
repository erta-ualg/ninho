import { SOFTWARE_AREAS } from "./softwareReports";

export const SYSTEM_REPORT_ACTIVITIES: Record<string, string[]> = {
  SU: ["Design", "Simulation", "Fabrication", "Assembly", "Testing"],
  ST: ["Design", "Fabrication", "Assembly", "Setup", "Testing"],
  BR: ["Design", "Fabrication", "Assembly", "Bleeding / setup", "Testing"],
  WT: ["Selection", "Setup", "Testing"],
  FR: ["CAD / design", "FEA", "Machining", "Welding", "Inspection", "Assembly"],
  MS: ["Design", "Machining", "Welding", "Assembly", "Testing"],
  ET: ["Schematic", "PCB", "Soldering", "Firmware", "Bench testing"],
  LV: ["Wiring", "Harnesses", "Integration", "Safety testing"],
  DT: ["Sensor setup", "Data logger", "Dashboard", "Track validation"],
};

export const SOFTWARE_REPORT_ACTIVITIES: Record<string, string[]> = {
  "electronics-programming": ["Firmware", "Drivers", "CAN", "Testing"],
  telemetry: [
    "Data acquisition",
    "Processing",
    "Visualization",
    "Logging",
    "Validation",
  ],
  "software-project": [
    "Architecture",
    "Frontend",
    "Backend",
    "Deployment",
    "Documentation",
    "Testing",
  ],
};

export type ReportArea = { code: string; label: string };

function suffix(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function expandSystemReportAreas(systems: ReportArea[]): ReportArea[] {
  return systems.flatMap((system) => [
    system,
    ...(SYSTEM_REPORT_ACTIVITIES[system.code] ?? []).map((activity) => ({
      code: `${system.code}__${suffix(activity)}`,
      label: `${system.label} - ${activity}`,
    })),
  ]);
}

export const SOFTWARE_REPORT_AREAS: ReportArea[] = SOFTWARE_AREAS.flatMap(
  (area) => [
    area,
    ...(SOFTWARE_REPORT_ACTIVITIES[area.code] ?? []).map((activity) => ({
      code: `${area.code}__${suffix(activity)}`,
      label: `${area.label} - ${activity}`,
    })),
  ],
);
