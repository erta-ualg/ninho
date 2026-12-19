/**
 * Seed the local Firestore emulator with a signed-in user and a few sample
 * records. Auth is NOT emulated: sign in with the real Google account whose
 * email you pass here, then switch roles by editing the `department` field of
 * `users/{email}` in the Emulator UI (http://localhost:4000).
 *
 * Usage:
 *   PowerShell: $env:SEED_EMAIL="you@example.com"; npm run seed:emulator
 *   bash:       SEED_EMAIL=you@example.com npm run seed:emulator
 *
 * Optional: SEED_USERNAME (default DevUser), SEED_DEPARTMENT (default
 * software), SEED_PROJECT_ID (default meganinho-fc826).
 */
process.env.FIRESTORE_EMULATOR_HOST ??= "localhost:8090";

const { initializeApp } = await import("firebase-admin/app");
const { getFirestore, FieldValue } = await import("firebase-admin/firestore");

const projectId = process.env.SEED_PROJECT_ID ?? "meganinho-fc826";
const email = (process.env.SEED_EMAIL ?? "").trim().toLowerCase();
const username = (process.env.SEED_USERNAME ?? "DevUser").trim();
const department = (process.env.SEED_DEPARTMENT ?? "software").trim();

const validDepartments = new Set([
  "dynamics",
  "cha6aero",
  "powtelec",
  "software",
  "teamleader",
  "mechtechdir",
  "electechdir",
  "marketing",
  "management",
]);

if (!email) {
  console.error(
    "Set SEED_EMAIL to the Google account you sign in with, e.g. SEED_EMAIL=you@example.com npm run seed:emulator",
  );
  process.exit(1);
}
if (!/^[A-Z][A-Za-z0-9]*$/.test(username)) {
  console.error(
    `SEED_USERNAME "${username}" must be PascalCase with no spaces (e.g. DevUser).`,
  );
  process.exit(1);
}
if (!validDepartments.has(department)) {
  console.error(
    `SEED_DEPARTMENT "${department}" must be one of: ${[...validDepartments].join(", ")}.`,
  );
  process.exit(1);
}

initializeApp({ projectId });
const db = getFirestore();

const parts = [
  {
    id: "FS26-SUS-001",
    displayName: "Front Upper Wishbone",
    system: "Suspension",
    system_code: "SU",
    weMade: false,
    supplier: "Sample Supplier",
    material: "Alu 7075-T6",
    cost_eur: 120,
    weight_g: 850,
    status: "Active",
    cad_url: "",
    rationale: "Seeded for local development",
    qty_per_car: 2,
    qty_spares: 0,
    is_assembly: false,
    parent_assembly: "",
    processes: ["CNC 3-Axis"],
    fasteners: ["M6x1.0 Titanium Bolt x4"],
    datasheet_url: "",
    certifications: [],
    serial_number: "",
    comments: "Seeded for local development",
    cost_eur_total: 240,
    fsg_part_no: "",
    assembly: "Front Suspension",
    sub_assembly: "Wishbones",
    makebuy: "b",
  },
  {
    id: "FS26-ET-001",
    displayName: "Main Harness",
    system: "Electronics",
    system_code: "ET",
    weMade: true,
    supplier: "",
    material: "Copper / TXL",
    cost_eur: 340,
    weight_g: 2100,
    status: "Active",
    cad_url: "",
    rationale: "Seeded for local development",
    qty_per_car: 1,
    qty_spares: 0,
    is_assembly: true,
    parent_assembly: "",
    processes: ["Crimp", "Loom"],
    fasteners: [],
    datasheet_url: "",
    certifications: [],
    serial_number: "",
    comments: "Seeded for local development",
    cost_eur_total: 340,
    fsg_part_no: "",
    assembly: "Electrical",
    sub_assembly: "Harness",
    makebuy: "m",
  },
];

const systems = [
  {
    id: "dyn-tire-definition",
    department: "deps-dynamics",
    label: "Tire definition",
    startDate: "2026-01-05",
    endDate: "2026-02-15",
    order: 1,
  },
  {
    id: "sw-beamng-car",
    department: "deps-software",
    label: "BeamNG car",
    startDate: "",
    endDate: "",
    order: 1,
  },
];

const tasks = [
  {
    id: "seed-task-dynamics-1",
    department: "deps-dynamics",
    title: "Bleed the brakes before test day",
    startDate: "2026-01-10",
    endDate: "2026-01-12",
    completed: false,
    status: "open",
    priority: "high",
    cancelled: false,
    feedbackId: "",
    createdBy: username,
    assignees: [username],
    createdAt: FieldValue.serverTimestamp(),
    completedAt: null,
  },
  {
    id: "seed-task-software-1",
    department: "deps-software",
    title: "Wire the telemetry dashboard",
    startDate: "2026-01-15",
    endDate: "2026-01-20",
    completed: false,
    status: "in_progress",
    priority: "medium",
    cancelled: false,
    feedbackId: "FB-001",
    createdBy: username,
    assignees: [username],
    createdAt: FieldValue.serverTimestamp(),
    completedAt: null,
  },
];

const calendarEvents = [
  {
    id: "seed-event-public-1",
    kind: "meeting",
    title: "Weekly team meeting",
    description: "Seeded for local development",
    startDate: "2026-01-12",
    startTime: "18:00",
    endDate: "2026-01-12",
    endTime: "19:00",
    allDay: false,
    category: "meeting",
    audience: ["public"],
    assignees: [],
    departments: [],
    createdBy: username,
    source: "manual",
    sourceId: "",
    competitionId: "",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  },
  {
    id: "seed-deadline-public-1",
    kind: "deadline",
    title: "Design freeze",
    description: "Seeded for local development",
    startDate: "2026-01-30",
    startTime: "",
    endDate: "2026-01-30",
    endTime: "",
    allDay: true,
    category: "deadline",
    audience: ["public"],
    assignees: [],
    departments: [],
    createdBy: username,
    source: "manual",
    sourceId: "",
    competitionId: "",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  },
];

const competitions = [
  {
    id: "seed-competition-1",
    name: "Formula Student Germany",
    season: "FS26",
    startDate: "2026-08-10",
    endDate: "2026-08-15",
    location: "Hockenheimring",
    status: "planned",
    createdBy: username,
    createdAt: FieldValue.serverTimestamp(),
  },
];

const feedbackItems = [
  {
    id: "seed-feedback-1",
    displayId: "FB-001",
    title: "Telemetry dashboard link is stale",
    description: "Seeded for local development",
    type: "bug",
    priority: "medium",
    status: "open",
    author: username,
    department,
    taskId: "seed-task-software-1",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  },
];

const batch = db.batch();

batch.set(db.collection("users").doc(email), {
  email,
  username,
  department,
  leadership: [],
  photoURL: "",
  createdAt: FieldValue.serverTimestamp(),
});

batch.set(db.collection("members").doc(username), {
  username,
  department,
  photoURL: "",
});

for (const part of parts) {
  const { id, ...data } = part;
  batch.set(db.collection("parts").doc(id), data);
}

for (const system of systems) {
  const { id, ...data } = system;
  batch.set(db.collection("systems").doc(id), data);
}

batch.set(db.collection("system_status").doc("dyn-tire-definition"), {
  completion: 40,
  note: "Seeded for local development",
  startDate: "2026-01-05",
  endDate: "2026-02-15",
  reportedBy: username,
  updatedAt: FieldValue.serverTimestamp(),
});

for (const task of tasks) {
  const { id, ...data } = task;
  batch.set(db.collection("tasks").doc(id), data);
}

batch.set(db.collection("scratchpads").doc("deps-dynamics"), {
  text: "Seed notes for Dynamics.",
  updatedAt: FieldValue.serverTimestamp(),
});

batch.set(db.collection("scratchpads").doc("deps-software"), {
  text: "Seed notes for Software.",
  updatedAt: FieldValue.serverTimestamp(),
});

for (const event of calendarEvents) {
  const { id, ...data } = event;
  batch.set(db.collection("calendar_events").doc(id), data);
}

for (const competition of competitions) {
  const { id, ...data } = competition;
  batch.set(db.collection("competitions").doc(id), data);
}

for (const item of feedbackItems) {
  const { id, ...data } = item;
  batch.set(db.collection("feedback").doc(id), data);
}

batch.set(db.collection("counters").doc("feedback"), {
  count: feedbackItems.length,
});

await batch.commit();

console.log(
  `Seeded Firestore emulator at ${process.env.FIRESTORE_EMULATOR_HOST} (project ${projectId}).`,
);
console.log(`  users/${email} -> ${username}, ${department}`);
console.log(`  members/${username}`);
console.log(
  `  ${parts.length} parts, ${systems.length} systems, ${tasks.length} tasks`,
);
console.log(
  `  ${calendarEvents.length} events, ${competitions.length} competitions, ${feedbackItems.length} feedback items`,
);
console.log(
  `Sign in as ${email}, then edit users/${email}.department in the Emulator UI to test other roles.`,
);
