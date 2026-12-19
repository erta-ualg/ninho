import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../lib/authContext";
import {
  addNote,
  deleteNote,
  getMyNotes,
  updateNote,
  type Note,
  type NoteScope,
} from "../../lib/notes";

interface Draft {
  title: string;
  body: string;
  scope: NoteScope;
  sharedWith: string;
}

const EMPTY_DRAFT: Draft = {
  title: "",
  body: "",
  scope: "personal",
  sharedWith: "",
};

const SCOPE_LABEL: Record<NoteScope, string> = {
  personal: "Personal",
  department: "Department",
  shared: "Shared",
};

export default function NotesPage() {
  const auth = useAuth();
  const username = auth.state === "authorized" ? auth.profile.username : "";
  const department = auth.state === "authorized" ? auth.profile.department : "";

  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    getMyNotes(username, department)
      .then((list) => {
        if (cancelled) return;
        setNotes(list);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Could not load your notes.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [username, department, reloadKey]);

  const visibleNotes = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(term) ||
        n.body.toLowerCase().includes(term),
    );
  }, [notes, search]);

  function reload() {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }

  function startNew() {
    setSelectedId("new");
    setDraft(EMPTY_DRAFT);
  }

  function openNote(note: Note) {
    setSelectedId(note.id);
    setDraft({
      title: note.title,
      body: note.body,
      scope: note.scope,
      sharedWith: note.sharedWith
        .filter((u) => u !== note.ownerUsername)
        .join(", "),
    });
  }

  async function handleSave() {
    if (!username || !selectedId) return;
    setSaving(true);
    setError(null);
    try {
      const others = draft.sharedWith
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const input = {
        title: draft.title.trim() || "Untitled",
        body: draft.body,
        scope: draft.scope,
        department: draft.scope === "department" ? department : "",
        // The owner is always included so shared notes show up in their own list.
        sharedWith:
          draft.scope === "shared" ? [...new Set([username, ...others])] : [],
      };
      if (selectedId === "new") await addNote(username, input);
      else await updateNote(selectedId, input);
      setSelectedId(null);
      reload();
    } catch {
      setError("Could not save the note.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!selectedId || selectedId === "new") return;
    if (!window.confirm("Delete this note?")) return;
    setSaving(true);
    setError(null);
    try {
      await deleteNote(selectedId);
      setSelectedId(null);
      reload();
    } catch {
      setError("Could not delete the note.");
    } finally {
      setSaving(false);
    }
  }

  const canEdit =
    selectedId === "new" ||
    notes.find((n) => n.id === selectedId)?.ownerUsername === username;

  return (
    <div className="max-w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
          <h1 className="text-3xl font-semibold">Notes</h1>
        </div>
        <button className="btn btn-primary btn-sm" onClick={startNew}>
          New note
        </button>
      </div>

      {error && (
        <div role="alert" className="alert alert-error">
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body gap-3">
            <input
              className="input input-bordered input-sm w-full"
              placeholder="Search notes"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {loading ? (
              <p className="text-center text-base-content/50">Loading…</p>
            ) : visibleNotes.length === 0 ? (
              <p className="text-center text-base-content/50">No notes yet.</p>
            ) : (
              <ul className="menu w-full p-0">
                {visibleNotes.map((note) => (
                  <li key={note.id}>
                    <button
                      className={selectedId === note.id ? "menu-active" : ""}
                      onClick={() => openNote(note)}
                    >
                      <span className="truncate font-medium">
                        {note.title || "Untitled"}
                      </span>
                      <span className="badge badge-sm badge-ghost">
                        {SCOPE_LABEL[note.scope]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-box">
          <div className="card-body gap-3">
            {selectedId === null ? (
              <p className="text-center text-base-content/50">
                Select a note or create a new one.
              </p>
            ) : (
              <>
                <input
                  className="input input-bordered w-full"
                  placeholder="Title"
                  value={draft.title}
                  disabled={!canEdit}
                  onChange={(e) =>
                    setDraft({ ...draft, title: e.target.value })
                  }
                />
                <textarea
                  className="textarea textarea-bordered min-h-64 w-full font-mono text-sm"
                  placeholder="Write in plain text or Markdown"
                  value={draft.body}
                  disabled={!canEdit}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    className="select select-bordered select-sm"
                    value={draft.scope}
                    disabled={!canEdit}
                    onChange={(e) =>
                      setDraft({ ...draft, scope: e.target.value as NoteScope })
                    }
                  >
                    <option value="personal">Personal</option>
                    <option value="department">Department</option>
                    <option value="shared">Shared</option>
                  </select>
                  {draft.scope === "shared" && (
                    <input
                      className="input input-bordered input-sm flex-1"
                      placeholder="Usernames, separated by commas"
                      value={draft.sharedWith}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setDraft({ ...draft, sharedWith: e.target.value })
                      }
                    />
                  )}
                </div>
                {canEdit ? (
                  <div className="flex gap-2">
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      Save
                    </button>
                    {selectedId !== "new" && (
                      <button
                        className="btn btn-error btn-outline btn-sm"
                        onClick={handleDelete}
                        disabled={saving}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-base-content/60">
                    Only the author can edit this note.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
