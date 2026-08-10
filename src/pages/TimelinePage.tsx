"use client"

import { useMemo, useState } from "react"
import { Gantt } from "@/components/ui/reui-gantt"
import { GanttNav } from "@/components/ui/reui-gantt-utils/gantt-nav"
import { GanttView } from "@/components/ui/reui-gantt-utils/gantt-view"
import { addDays, startOfDay, startOfWeek } from "date-fns"
import type { GanttEvent, GanttResource } from "@/components/ui/reui-gantt-utils/gantt-types"

const DEPARTMENTS: GanttResource[] = [
  {
    id: "suspension",
    title: "Suspension",
    children: [
      { id: "sus-geometry", title: "Geometry setup" },
      { id: "sus-arms", title: "Control arms" },
      { id: "sus-dampers", title: "Damper calibration" },
    ],
  },
  {
    id: "brakes",
    title: "Brakes",
    children: [
      { id: "brk-caliper", title: "Caliper redesign" },
      { id: "brk-pedal", title: "Pedal box" },
    ],
  },
  {
    id: "powertrain",
    title: "Powertrain",
    children: [
      { id: "pt-inverter", title: "Inverter firmware" },
      { id: "pt-hv", title: "HV system" },
    ],
  },
  {
    id: "electronics",
    title: "Electronics",
    children: [
      { id: "el-datalog", title: "Data logger" },
      { id: "el-dashboard", title: "Dashboard display" },
    ],
  },
  {
    id: "cooling",
    title: "Cooling",
    children: [
      { id: "cl-radiator", title: "Radiator duct" },
      { id: "cl-pump", title: "Coolant pump" },
    ],
  },
  {
    id: "bodywork",
    title: "Bodywork",
    children: [
      { id: "bw-sidepod", title: "Sidepod inlet" },
      { id: "bw-nose", title: "Nose cone" },
    ],
  },
]

function buildTimelineBars(anchor: Date): GanttEvent[] {
  const week = startOfWeek(startOfDay(anchor), { weekStartsOn: 1 })
  const day = (offset: number) => addDays(week, offset)
  const bar = (id: string, title: string, rid: string, startOff: number, days: number, color: string, progress?: number): GanttEvent => ({
    id, title, start: day(startOff), end: day(startOff + days), allDay: true, color, resourceId: rid, progress,
  })

  return [
    bar("b1", "Geometry analysis", "sus-geometry", -14, 5, "var(--color-cyan-500)", 100),
    bar("b2", "A-arm FEA", "sus-arms", -10, 7, "var(--color-sky-500)", 90),
    bar("b3", "Damper tune v2", "sus-dampers", -4, 6, "var(--color-blue-500)", 40),
    bar("b4", "Caliper v3 CAD", "brk-caliper", -8, 5, "var(--color-orange-500)", 85),
    bar("b5", "Pedal box mount", "brk-pedal", -3, 4, "var(--color-amber-500)", 60),
    bar("b6", "Inverter flash", "pt-inverter", -6, 3, "var(--color-red-500)", 100),
    bar("b7", "HV precharge test", "pt-hv", -2, 4, "var(--color-rose-500)", 30),
    bar("b8", "Logger integration", "el-datalog", -7, 5, "var(--color-violet-500)", 75),
    bar("b9", "Dash PCB rev", "el-dashboard", -1, 5, "var(--color-purple-500)", 20),
    bar("b10", "Radiator duct CFD", "cl-radiator", -5, 4, "var(--color-teal-500)", 80),
    bar("b11", "Pump spec review", "cl-pump", 0, 3, "var(--color-emerald-500)", 10),
    bar("b12", "Sidepod inlet v2", "bw-sidepod", -9, 6, "var(--color-lime-500)", 95),
    bar("b13", "Nose cone mold", "bw-nose", -3, 5, "var(--color-green-500)", 50),
  ]
}

export default function TimelinePage() {
  const bars = useMemo(() => buildTimelineBars(new Date()), [])
  const [resources] = useState<GanttResource[]>(DEPARTMENTS)

  return (
    <div className="max-w-full">
      <div className="flex items-center gap-3 mb-6">
        <h1 className="text-3xl font-bold">Timeline</h1>
        <div className="badge badge-outline badge-info gap-1">
          <span className="size-2 rounded-full bg-info animate-pulse" />
          {bars.length} tasks
        </div>
      </div>

      <div className="rounded-box border border-base-300 overflow-hidden bg-base-100">
        <Gantt
          defaultEvents={bars}
          resources={resources}
          defaultScale="month"
          treePanel={{ width: 240 }}
          className="h-[560px] w-full"
        >
          <GanttNav />
          <GanttView />
        </Gantt>
      </div>
    </div>
  )
}
