"use client"

import type { SVGProps } from "react"

type IconLibraryName = "lucide" | "tabler" | "hugeicons" | "phosphor" | "remixicon"

type IconPlaceholderProps = {
  [K in IconLibraryName]?: string
} & SVGProps<SVGSVGElement>

const ICON_PATHS: Record<string, React.ReactNode> = {
  CheckIcon: <path d="M20 6 9 17l-5-5" />,
  ChevronDownIcon: <path d="m6 9 6 6 6-6" />,
  ChevronLeftIcon: <path d="m15 18-6-6 6-6" />,
  ChevronRightIcon: <path d="m9 18 6-6-6-6" />,
  CalendarIcon: (
    <>
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
    </>
  ),
  RepeatIcon: (
    <>
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </>
  ),
  GripVerticalIcon: (
    <>
      <circle cx="9" cy="5" r="1" />
      <circle cx="9" cy="12" r="1" />
      <circle cx="9" cy="19" r="1" />
      <circle cx="15" cy="5" r="1" />
      <circle cx="15" cy="12" r="1" />
      <circle cx="15" cy="19" r="1" />
    </>
  ),
  MinusIcon: <path d="M5 12h14" />,
  PlusIcon: (
    <>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </>
  ),
}

/** Unknown icon fallback: a small square so nothing renders empty. */
const FALLBACK = <rect x="3" y="3" width="18" height="18" rx="2" />

/**
 * Local IconPlaceholder — ReUI's component resolves icon names against a
 * registry of five icon libraries. This project ships none of those, so this
 * simplified twin renders the preferred (lucide) name as inline SVG.
 */
export function IconPlaceholder({
  lucide,
  tabler,
  hugeicons,
  phosphor,
  remixicon,
  children,
  ...props
}: IconPlaceholderProps) {
  const name = lucide ?? tabler ?? hugeicons ?? phosphor ?? remixicon
  return (
    <svg
      data-slot="icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {name ? (ICON_PATHS[name] ?? FALLBACK) : children}
    </svg>
  )
}