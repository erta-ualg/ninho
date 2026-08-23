/**
 * Department → system codes ownership for completion reporting.
 * Keys match App.tsx route keys. System display names are derived from the
 * parts documents themselves (no hardcoded labels here).
 *
 * marketing and management own no systems (read-only for reporting).
 */
export const DEPARTMENT_SYSTEM_CODES: Record<string, string[]> = {
  'deps-dynamics': ['SU', 'ST', 'BR', 'WT'],
  'deps-cha6aero': ['FR', 'MS'],
  'deps-powtelec': ['ET', 'LV', 'DT'],
  'deps-marketing': [],
  'deps-management': [],
}

/** Human label for each department, used for badges etc. */
export const DEPARTMENT_LABELS: Record<string, string> = {
  'deps-dynamics': 'Dynamics',
  'deps-cha6aero': 'Chassis / Aero',
  'deps-powtelec': 'PowT / Elec',
  'deps-software': 'Software',
  'deps-marketing': 'Marketing',
  'deps-management': 'Management',
}
