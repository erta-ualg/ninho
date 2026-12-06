import { useState } from "react";

/**
 * One-line clamped comment cell. Hovering (or focusing) reveals the full text in a
 * native tooltip; clicking expands the cell so long comments can be read in place
 * without opening the editor.
 */
export function CommentCell({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const value = text.trim();

  if (!value) return <span>—</span>;

  if (expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(false)}
        title="Click to collapse"
        className="block w-full cursor-pointer text-left whitespace-pre-wrap break-words hover:text-base-content"
      >
        {value}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setExpanded(true)}
      title={value}
      className="block w-full cursor-pointer truncate text-left hover:text-base-content"
    >
      {value}
    </button>
  );
}
