export type TvsdFieldKind = "text" | "narrative" | "config-ref";

export interface TvsdField {
  id: string;
  label: string;
  kind: TvsdFieldKind;
  refParamId?: string;
}

export interface TvsdSubsection {
  id: string;
  label: string;
  fields: TvsdField[];
}

export interface TvsdSection {
  id: string;
  label: string;
  subsections: TvsdSubsection[];
}

export interface ForecastDiscipline {
  id: string;
  label: string;
}

const f = (
  id: string,
  label: string,
  kind: TvsdFieldKind = "text",
  refParamId?: string,
): TvsdField =>
  refParamId ? { id, label, kind, refParamId } : { id, label, kind };

export const FORECAST_DISCIPLINES: ForecastDiscipline[] = [
  { id: "autoX", label: "AutoX" },
  { id: "dvAutoX", label: "DV AutoX" },
  { id: "acceleration", label: "Acceleration" },
  { id: "dvAcceleration", label: "DV Acceleration" },
  { id: "skidpad", label: "Skidpad" },
  { id: "dvSkidpad", label: "DV Skidpad" },
  { id: "endurance", label: "Endurance" },
];

export const TVSD_TEMPLATE: TvsdSection[] = [
  {
    id: "general",
    label: "General Information",
    subsections: [
      {
        id: "general",
        label: "",
        fields: [
          f("team", "Team"),
          f("university", "University"),
          f("carNumber", "Car number"),
          f("teamPage", "Team page"),
          f("releaser", "Releaser"),
          f("date", "Date"),
        ],
      },
    ],
  },
  {
    id: "targets",
    label: "Targets",
    subsections: [
      {
        id: "targets",
        label: "",
        fields: [f("targetsNarrative", "Subsystem breakdown", "narrative")],
      },
    ],
  },
  {
    id: "forecast",
    label: "Performance Forecast",
    subsections: [{ id: "forecast", label: "", fields: [] }],
  },
  {
    id: "mechanical",
    label: "Mechanical / Structural Engineering",
    subsections: [
      {
        id: "chassis",
        label: "Chassis & Primary Structure",
        fields: [
          f("chassisConstruction", "Chassis construction"),
          f("bareFrameWeight", "Bare frame weight"),
          f(
            "torsionalStiffness",
            "Chassis torsional stiffness",
            "config-ref",
            "fr.torsionalStiffness",
          ),
          f("crushZoneMaterial", "Crush zone material"),
          f("feaStack", "Primary FEA/CAE stack"),
          f("chassisNarrative", "Design trade-off", "narrative"),
        ],
      },
      {
        id: "aero",
        label: "Aerodynamics & Attachments",
        fields: [
          f("aeroPackageMass", "Aero package mass"),
          f("frontWingMounting", "Front wing mounting strategy"),
          f("underbodyAttachment", "Underbody / diffuser attachment"),
          f("aeroNarrative", "Design trade-off", "narrative"),
        ],
      },
    ],
  },
  {
    id: "driver",
    label: "Driver Interface",
    subsections: [
      {
        id: "controls",
        label: "Controls & Displays",
        fields: [
          f("steeringWheelControls", "Steering wheel controls"),
          f("driverInfoSystem", "Primary driver information system"),
          f("criticalInfo", "Critical info displayed"),
          f("pedalCharacteristics", "Pedal characteristics"),
          f("controlsNarrative", "Interface design balance", "narrative"),
        ],
      },
      {
        id: "ergonomics",
        label: "Ergonomics & Safety Integration",
        fields: [
          f("pedalBoxAdjustability", "Pedal box adjustability"),
          f("seatIntegration", "Seat integration"),
          f("driverVisibility", "Driver visibility"),
          f("steeringWheel", "Steering wheel"),
        ],
      },
    ],
  },
  {
    id: "tractive",
    label: "Tractive System",
    subsections: [
      {
        id: "accumulator",
        label: "Accumulator & Cooling",
        fields: [
          f("accumulatorCell", "Accumulator cell"),
          f(
            "voltage",
            "Voltage (nominal / max)",
            "config-ref",
            "et.batteryVoltage",
          ),
          f("usableEnergy", "Usable energy capacity"),
          f("peakDischargeRegen", "Peak discharge / regen power"),
          f("coolingLayout", "Cooling system layout"),
          f("coolantFlow", "Nominal coolant flow rate"),
          f("accumulatorNarrative", "Design trade-off", "narrative"),
        ],
      },
      {
        id: "drivetrain",
        label: "Motor, Gearbox & Inverter",
        fields: [
          f("motorConfig", "Motor configuration"),
          f("motorPeakPower", "Motor type & peak power"),
          f("gearbox", "Gearbox"),
          f("inverter", "Inverter"),
          f("switchingFreq", "Switching frequency"),
        ],
      },
    ],
  },
  {
    id: "lv",
    label: "LV-Electrics / Electronics",
    subsections: [
      {
        id: "power",
        label: "Power & Distribution",
        fields: [
          f("lvBattery", "LV battery"),
          f("powerDistribution", "Power distribution"),
          f("harnessMass", "Wiring harness mass"),
          f("connectors", "Primary connectors"),
          f("peakLoad", "Peak load"),
          f(
            "powerNarrative",
            "Electrical architecture & reliability",
            "narrative",
          ),
        ],
      },
      {
        id: "safety",
        label: "Safety & Control",
        fields: [
          f("keyControlUnits", "Key control units"),
          f("commProtocols", "Key communication protocols"),
          f("criticalSensor", "Critical sensor"),
        ],
      },
    ],
  },
  {
    id: "performance",
    label: "Vehicle Performance",
    subsections: [
      {
        id: "performance",
        label: "",
        fields: [
          f("performancePrioritisation", "Performance prioritisation"),
          f("torqueControl", "Torque control strategy"),
          f("suspensionType", "Suspension type (F/R)"),
          f("steeringSystem", "Steering system"),
          f("lockToLock", "Steering lock-to-lock"),
          f("damperType", "Damper type"),
          f("brakeSystem", "Brake system"),
          f("brakeDiscs", "Brake discs"),
          f("tire", "Tire"),
          f(
            "performanceNarrative",
            "Simulation & test correlation",
            "narrative",
          ),
        ],
      },
    ],
  },
  {
    id: "software",
    label: "Software",
    subsections: [
      {
        id: "software",
        label: "",
        fields: [
          f("vcuUpdateRate", "VCU update rate"),
          f("dataLogging", "Data logging"),
          f("telemetryMethod", "Telemetry method"),
          f("cicdPipeline", "CI/CD pipeline"),
          f("safetyMechanisms", "Primary safety mechanisms"),
          f(
            "softwareNarrative",
            "Software functional safety & robustness",
            "narrative",
          ),
        ],
      },
    ],
  },
  {
    id: "autonomous",
    label: "Autonomous Functionality",
    subsections: [
      {
        id: "autonomous",
        label: "",
        fields: [f("notApplicable", "Autonomous functionality")],
      },
    ],
  },
];

export function getTvsdSections(): TvsdSection[] {
  return TVSD_TEMPLATE;
}

export function getTvsdFields(): TvsdField[] {
  return TVSD_TEMPLATE.flatMap((section) =>
    section.subsections.flatMap((sub) => sub.fields),
  );
}

export function findTvsdField(id: string): TvsdField | undefined {
  return getTvsdFields().find((field) => field.id === id);
}
