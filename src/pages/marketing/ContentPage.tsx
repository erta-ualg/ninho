import { useEffect, useState } from "react";
import MarketingListPage, { type MarketingField } from "./MarketingListPage";
import {
  addContent,
  CONTENT_PLATFORMS,
  CONTENT_STATUSES,
  deleteContent,
  getContent,
  updateContent,
  type ContentInput,
  type ContentItem,
} from "../../lib/content";
import { canEditMarketing } from "../../lib/auth";
import { useAuth } from "../../lib/authContext";
import { safeHref } from "../../lib/url";
const fields: readonly MarketingField[] = [
  {
    key: "platform",
    label: "Platform",
    type: "select",
    options: CONTENT_PLATFORMS,
  },
  { key: "topic", label: "Topic", required: true },
  { key: "date", label: "Date", type: "date", required: true },
  { key: "time", label: "Time", type: "time" },
  { key: "status", label: "Status", type: "select", options: CONTENT_STATUSES },
  { key: "link", label: "Link" },
  { key: "notes", label: "Notes", type: "textarea" },
];
const empty: Record<string, string | number> = {
  platform: "Instagram",
  topic: "",
  date: "",
  time: "",
  status: "draft",
  link: "",
  notes: "",
};
export default function ContentPage() {
  const auth = useAuth();
  const editable =
    auth.state === "authorized" && canEditMarketing(auth.profile.department);
  const [rows, setRows] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = () =>
    getContent()
      .then(setRows)
      .finally(() => setLoading(false));
  useEffect(() => {
    void reload();
  }, []);
  return (
    <MarketingListPage
      title="Content"
      description="Plan and track the team's public content."
      rows={rows}
      loading={loading}
      editable={editable}
      fields={fields}
      empty={empty}
      columns={[
        { key: "date", label: "Date" },
        { key: "platform", label: "Platform" },
        { key: "topic", label: "Topic" },
        { key: "status", label: "Status" },
        { key: "link", label: "Link" },
      ]}
      getSearchText={(r) => `${r.platform} ${r.topic} ${r.status}`}
      formatCell={(r, key) =>
        key === "link" && safeHref(r.link) ? (
          <a
            className="link link-primary"
            href={safeHref(r.link)}
            target="_blank"
            rel="noreferrer"
          >
            Open
          </a>
        ) : (
          String((r as unknown as Record<string, unknown>)[key] || "—")
        )
      }
      onSave={async (v, row) => {
        const input = v as unknown as ContentInput;
        if (row) await updateContent(row.id, input);
        else await addContent(input);
        await reload();
      }}
      onDelete={async (row) => {
        await deleteContent(row.id);
        await reload();
      }}
    />
  );
}
