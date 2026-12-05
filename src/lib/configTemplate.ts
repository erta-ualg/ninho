export interface ConfigParamDef {
  id: string;
  name: string;
  unit: string;
}

export interface ConfigSectionDef {
  id: string;
  title: string;
  systemCode?: string;
  params: ConfigParamDef[];
}

const p = (id: string, name: string, unit: string): ConfigParamDef => ({
  id,
  name,
  unit,
});

export const CONFIG_TEMPLATE: ConfigSectionDef[] = [
  {
    id: "overall",
    title: "Overall Specifications",
    params: [
      p("overall.weight", "Target weight (dry)", "kg"),
      p("overall.wheelbase", "Wheelbase", "mm"),
      p("overall.trackFront", "Track width (front)", "mm"),
      p("overall.trackRear", "Track width (rear)", "mm"),
      p("overall.groundClearance", "Ground clearance", "mm"),
    ],
  },
  {
    id: "su",
    title: "Suspension",
    systemCode: "SU",
    params: [
      p("su.rideHeightFront", "Ride height (front)", "mm"),
      p("su.rideHeightRear", "Ride height (rear)", "mm"),
      p("su.camberFront", "Camber (front)", "deg"),
      p("su.camberRear", "Camber (rear)", "deg"),
      p("su.toeFront", "Toe (front)", "mm"),
      p("su.toeRear", "Toe (rear)", "mm"),
      p("su.caster", "Caster", "deg"),
      p("su.springRateFront", "Spring rate (front)", "N/mm"),
      p("su.springRateRear", "Spring rate (rear)", "N/mm"),
    ],
  },
  {
    id: "st",
    title: "Steering",
    systemCode: "ST",
    params: [
      p("st.steeringRatio", "Steering ratio", ""),
      p("st.maxSteeringAngle", "Max steering angle", "deg"),
      p("st.lockToLock", "Lock to lock", "turns"),
      p("st.turnRadius", "Turning radius", "m"),
    ],
  },
  {
    id: "br",
    title: "Brakes",
    systemCode: "BR",
    params: [
      p("br.frontBias", "Brake bias (front)", "%"),
      p("br.frontRotorDiameter", "Front rotor diameter", "mm"),
      p("br.rearRotorDiameter", "Rear rotor diameter", "mm"),
      p("br.padCompound", "Brake pad compound", ""),
    ],
  },
  {
    id: "wt",
    title: "Wheels & Tires",
    systemCode: "WT",
    params: [
      p("wt.frontTyre", "Front tyre", ""),
      p("wt.rearTyre", "Rear tyre", ""),
      p("wt.frontPressure", "Front pressure (cold)", "psi"),
      p("wt.rearPressure", "Rear pressure (cold)", "psi"),
    ],
  },
  {
    id: "fr",
    title: "Frame",
    systemCode: "FR",
    params: [
      p("fr.frameMaterial", "Frame material", ""),
      p("fr.frameWeight", "Frame weight", "kg"),
      p("fr.torsionalStiffness", "Torsional stiffness", "Nm/deg"),
    ],
  },
  {
    id: "ms",
    title: "Monocoque / Structure",
    systemCode: "MS",
    params: [
      p("ms.monoWeight", "Monocoque weight", "kg"),
      p("ms.coreMaterial", "Core material", ""),
      p("ms.skinMaterial", "Skin material", ""),
    ],
  },
  {
    id: "et",
    title: "Electric Powertrain",
    systemCode: "ET",
    params: [
      p("et.motorUnit", "Motor unit", ""),
      p("et.motorPower", "Peak power", "kW"),
      p("et.motorTorque", "Peak torque", "N·m"),
      p("et.batteryCapacity", "Battery capacity", "kWh"),
      p("et.batteryVoltage", "Nominal voltage", "V"),
      p("et.maxRegen", "Max regen", "kW"),
    ],
  },
  {
    id: "lv",
    title: "Low Voltage",
    systemCode: "LV",
    params: [
      p("lv.lvBusVoltage", "LV bus voltage", "V"),
      p("lv.vcu", "VCU", ""),
      p("lv.driverDisplay", "Driver display", ""),
    ],
  },
  {
    id: "dt",
    title: "Drivetrain",
    systemCode: "DT",
    params: [
      p("dt.finalDriveRatio", "Final drive ratio", ""),
      p("dt.maxSpeed", "Top speed", "km/h"),
      p("dt.diffType", "Differential type", ""),
    ],
  },
];

export function getConfigSections(): ConfigSectionDef[] {
  return CONFIG_TEMPLATE;
}

export function getConfigParams(): ConfigParamDef[] {
  return CONFIG_TEMPLATE.flatMap((s) => s.params);
}

export function findParam(id: string): ConfigParamDef | undefined {
  return getConfigParams().find((p) => p.id === id);
}
