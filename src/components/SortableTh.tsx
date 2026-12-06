import type { SortDirection } from "../lib/useSort";

export function SortableTh({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
  className,
}: {
  label: string;
  sortKey: string;
  activeKey: string;
  direction: SortDirection;
  onSort: (key: string) => void;
  className?: string;
}) {
  const active = activeKey === sortKey;
  return (
    <th className={className}>
      <button
        type="button"
        className="inline-flex items-center gap-1 select-none hover:text-base-content"
        onClick={() => onSort(sortKey)}
      >
        {label}
        <span
          className={"text-[10px] " + (active ? "opacity-100" : "opacity-30")}
        >
          {active && direction === "desc" ? "▼" : "▲"}
        </span>
      </button>
    </th>
  );
}
