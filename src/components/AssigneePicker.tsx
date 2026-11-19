import { useEffect, useMemo, useRef, useState } from "react";
import { safePhotoUrl } from "../lib/accessRequests";
import type { Member } from "../lib/members";

type Props = {
  /** The ENTIRE team (already loaded by the caller). */
  members: Member[];
  /** Selected usernames; may include names missing from members. */
  selected: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
};

/** Multi-assignee dropdown: a trigger showing selected chips, opening a
 *  panel with a search box and a checkbox list. Filtering is pure
 *  client-side over the loaded members list — no database queries. */
export default function AssigneePicker({
  members,
  selected,
  onChange,
  disabled = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on any outside click.
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (
        rootRef.current &&
        event.target instanceof Node &&
        !rootRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q === ""
      ? members
      : members.filter((m) => m.username.toLowerCase().includes(q));
  }, [members, query]);

  // Current selections that are no longer in the members list (e.g. legacy
  // names) stay visible and removable, always unfiltered.
  const unknownSelected = selected.filter(
    (name) => !members.some((m) => m.username === name),
  );

  function toggle(name: string) {
    onChange(
      selected.includes(name)
        ? selected.filter((n) => n !== name)
        : [...selected, name],
    );
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className="input input-bordered input-sm flex min-h-9 w-full flex-wrap items-center gap-1 text-left"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        {selected.length === 0 ? (
          <span className="text-base-content/50">Assign to…</span>
        ) : (
          selected.map((name) => (
            <span
              key={name}
              className="badge badge-ghost badge-sm gap-1"
              onClick={(e) => {
                e.stopPropagation();
                toggle(name);
              }}
            >
              {name}
              <span aria-hidden>×</span>
            </span>
          ))
        )}
      </button>
      {open && (
        <div className="absolute z-50 mt-1 max-h-72 w-full overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-lg">
          <div className="border-b border-base-300 p-2">
            <input
              type="text"
              className="input input-bordered input-sm w-full"
              placeholder="Search the team…"
              value={query}
              autoFocus
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="max-h-56 overflow-y-auto p-1">
            {unknownSelected.map((name) => (
              <label
                key={name}
                className="flex cursor-pointer items-center gap-2 rounded-box px-2 py-1.5 text-sm hover:bg-base-200"
              >
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked
                  onChange={() => toggle(name)}
                />
                <span className="text-base-content/60">{name}</span>
              </label>
            ))}
            {filtered.length === 0 && unknownSelected.length === 0 ? (
              <p className="p-3 text-center text-sm text-base-content/50">
                No team members match.
              </p>
            ) : (
              filtered.map((member) => {
                const checked = selected.includes(member.username);
                const photo = safePhotoUrl(member.photoURL);
                return (
                  <label
                    key={member.username}
                    className="flex cursor-pointer items-center gap-2 rounded-box px-2 py-1.5 text-sm hover:bg-base-200"
                  >
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      checked={checked}
                      onChange={() => toggle(member.username)}
                    />
                    {photo ? (
                      <img
                        src={photo}
                        alt=""
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="size-6 rounded-full object-cover"
                      />
                    ) : (
                      <div className="grid size-6 place-items-center rounded-full bg-primary/15 text-[10px] font-medium">
                        {member.username.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    {member.username}
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
