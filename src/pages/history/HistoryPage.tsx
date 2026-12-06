export default function HistoryPage() {
  return (
    <div className="max-w-full space-y-6">
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-3xl font-bold">History</h1>
          <p className="text-sm italic text-base-content/50">
            Project activity feed, approvals, and structural changes.
          </p>
        </div>
        <div className="badge badge-outline badge-info">Activity</div>
      </div>

      <p className="max-w-2xl text-base-content/70">
        This page will hold the project activity feed, approvals, and recent
        structural changes.
      </p>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body">
          <h2 className="card-title text-lg">Planned sections</h2>
          <ul className="list-disc pl-5 text-sm text-base-content/70 space-y-2">
            <li>Recent commits and approvals</li>
            <li>Part status changes</li>
            <li>Config updates and test run links</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
