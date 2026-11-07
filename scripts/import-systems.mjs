/**
 * Seed the curated `systems` collection — the per-department system completion
 * plan. The engineering tracks come from the team leader's Gantt export
 * (gantt_schedule.csv); the Software tracks are added by hand because they are
 * not in that export, and carry no planned window.
 *
 * Each document id is a stable slug that doubles as the `system_status` report
 * id, so re-running this script never orphans a completion report.
 *
 * Usage (run from the outreach-import worktree, which has firebase-admin):
 *   node scripts/import-systems.mjs --dry-run
 *   node scripts/import-systems.mjs --key creds.json
 *   node scripts/import-systems.mjs --key creds.json --prune   # delete stale plan docs
 */
const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const prune = args.includes('--prune')
const keyIdx = args.indexOf('--key')
const keyPath = keyIdx >= 0 ? args[keyIdx + 1] : null

const DYNAMICS = 'deps-dynamics'
const CHA6AERO = 'deps-cha6aero'
const POWTELEC = 'deps-powtelec'
const SOFTWARE = 'deps-software'

/** [slug, department, label, planned start, planned end] — Gantt order, then Software. */
const SYSTEMS = [
  ['dyn-vehicle-dynamics-basics', DYNAMICS, 'Vehicle Dynamics and basic structure', '2026-09-29', '2027-02-26'],
  ['dyn-tire-definition', DYNAMICS, 'Tire definition', '2026-09-29', '2026-10-14'],
  ['dyn-wheelbase-cg-weight-1', DYNAMICS, '1st Wheelbase, Width, CG and Weight', '2026-10-14', '2026-10-30'],
  ['dyn-suspension-kinematics-steering', DYNAMICS, 'Suspension Kinematics & Steering', '2026-11-02', '2026-12-31'],
  ['dyn-brakes-definition', DYNAMICS, 'Brakes definition', '2026-12-01', '2027-01-29'],
  ['dyn-load-cases-lap-sim', DYNAMICS, 'Load cases & Lap time simulation', '2026-12-15', '2027-01-15'],
  ['dyn-wheelbase-cg-weight-2', DYNAMICS, '2nd iteration on CG and Weight', '2027-02-16', '2027-02-26'],

  ['cha-chassis-structure', CHA6AERO, 'Chassis Structure definition', '2026-11-16', '2027-02-15'],
  ['aero-aerodynamics', CHA6AERO, 'Aerodynamics', '2026-12-01', '2027-02-26'],
  ['aero-bodywork-design', CHA6AERO, 'Bodywork design', '2026-12-01', '2027-01-29'],
  ['aero-virtual-wind-tunnel', CHA6AERO, 'Virtual wind tunnel', '2027-01-01', '2027-02-15'],
  ['cha-final-analysis', CHA6AERO, 'Final Analysis and Corrections', '2027-02-16', '2027-02-26'],
  ['cha-cad-master-assembly', CHA6AERO, 'Full CAD Master Assembly & Packaging Check', '2027-02-15', '2027-02-26'],

  ['powt-powertrain-selection', POWTELEC, 'Powertrain selection', '2026-10-14', '2027-02-15'],
  ['powt-motor-selection', POWTELEC, 'Motor selection', '2026-10-14', '2026-10-30'],
  ['powt-mechanical', POWTELEC, 'Mechanical', '2026-11-02', '2027-02-15'],
  ['powt-differential-selection', POWTELEC, 'Differential selection', '2026-11-02', '2026-11-13'],
  ['powt-mounts-design', POWTELEC, 'Differential and Motor mounts design', '2026-11-16', '2026-12-31'],
  ['powt-rear-axles', POWTELEC, 'Rear Axles selection', '2027-01-01', '2027-02-15'],
  ['elec-accumulator', POWTELEC, 'Accumulator', '2026-10-15', '2027-02-26'],
  ['elec-cell-selection', POWTELEC, 'Cell selection', '2026-10-15', '2026-11-13'],
  ['elec-tsac', POWTELEC, 'TSAC Definition', '2026-11-16', '2027-02-15'],
  ['elec-components-selection', POWTELEC, 'Electronic components selection', '2026-12-01', '2027-01-29'],
  ['elec-handcart', POWTELEC, 'Handcart definition', '2027-02-15', '2027-02-26'],
  ['elec-low-voltage', POWTELEC, 'Low Voltage Electronics', '2026-11-16', '2027-02-26'],
  ['elec-circuits-design', POWTELEC, 'Circuits definition and design', '2026-11-16', '2026-12-31'],
  ['elec-circuits-validation', POWTELEC, 'Circuits validation', '2027-01-01', '2027-01-29'],
  ['elec-components-final', POWTELEC, 'Components selection', '2027-02-01', '2027-02-26'],
  ['powt-cooling-systems', POWTELEC, 'Fluid Dynamics & Cooling Systems', '2026-11-02', '2027-02-26'],
  ['powt-motor-inverter-cooling', POWTELEC, 'Motor & Inverter cooling definition', '2026-11-02', '2026-12-15'],
  ['elec-accumulator-cooling', POWTELEC, 'Accumulator cooling definition', '2026-12-01', '2027-01-29'],

  // Software tracks are not in the Gantt export, so they carry no planned
  // window; reporters set their own window when they file the report.
  ['sw-beamng-car', SOFTWARE, 'BeamNG car model', '', ''],
  ['sw-beamng-scenes', SOFTWARE, 'BeamNG scenes & test scenarios', '', ''],
  ['sw-telemetry-package', SOFTWARE, 'Onboard telemetry package', '', ''],
  ['sw-telemetry-integration', SOFTWARE, 'Telemetry integration', '', ''],
  ['sw-electronics-programming', SOFTWARE, 'Electronics programming', '', ''],
  ['sw-software-project', SOFTWARE, 'Software tooling', '', ''],
].map(([code, department, label, startDate, endDate], index) => ({
  code,
  department,
  label,
  startDate,
  endDate,
  order: index + 1,
}))

async function main() {
  console.log(`Systems: ${SYSTEMS.length}`)
  for (const dept of [DYNAMICS, CHA6AERO, POWTELEC, SOFTWARE]) {
    console.log(`  ${dept}: ${SYSTEMS.filter((s) => s.department === dept).length}`)
  }

  if (dryRun) {
    console.log('\nDry run — first 5:')
    for (const s of SYSTEMS.slice(0, 5)) console.log(JSON.stringify(s))
    return
  }

  let app
  try {
    const { initializeApp, cert, applicationDefault } = await import('firebase-admin/app')
    app = keyPath
      ? initializeApp({ credential: cert(keyPath) })
      : initializeApp({ credential: applicationDefault() })
  } catch (error) {
    console.error('Failed to initialize Firebase. Provide --key <path> or set GOOGLE_APPLICATION_CREDENTIALS.')
    console.error(error.message)
    process.exit(1)
  }

  const { getFirestore } = await import('firebase-admin/firestore')
  const db = getFirestore(app)
  const col = db.collection('systems')

  const batch = db.batch()
  for (const { code, ...rest } of SYSTEMS) {
    batch.set(col.doc(code), rest)
  }
  await batch.commit()
  console.log(`Wrote ${SYSTEMS.length} documents to 'systems'.`)

  if (prune) {
    const known = new Set(SYSTEMS.map((s) => s.code))
    const existing = await col.get()
    const stale = existing.docs.filter((d) => !known.has(d.id))
    if (stale.length > 0) {
      const pruneBatch = db.batch()
      for (const doc of stale) pruneBatch.delete(doc.ref)
      await pruneBatch.commit()
      console.log(`Pruned ${stale.length} stale plan document(s): ${stale.map((d) => d.id).join(', ')}`)
    } else {
      console.log('No stale plan documents to prune.')
    }
  }

  // Read back so a silent write failure is visible.
  const written = await col.get()
  const counts = {}
  for (const doc of written.docs) {
    const dept = doc.data().department ?? 'unknown'
    counts[dept] = (counts[dept] ?? 0) + 1
  }
  console.log(`Verified ${written.size} document(s) in 'systems':`, counts)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
