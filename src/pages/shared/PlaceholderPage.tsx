type Props = {
  title: string;
  description?: string;
};

/**
 * Route target for features whose pages land in follow-up workstreams
 * (#20–#22). Keeps the route registered and deep-linkable in the meantime.
 */
export default function PlaceholderPage({ title, description }: Props) {
  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="hazard-stripes h-6 w-10 shrink-0" aria-hidden />
        <div>
          <h1 className="text-4xl font-semibold">{title}</h1>
          {description && (
            <p className="text-sm italic text-base-content/50">{description}</p>
          )}
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 rounded-box">
        <div className="card-body items-center text-center">
          <span className="eyebrow">Route registered</span>
          <h2 className="card-title text-lg">{title} is on the way.</h2>
          <p className="max-w-md text-sm text-base-content/70">
            This page will be supplied by its feature workstream. The route,
            breadcrumb, and deep link are already wired up.
          </p>
        </div>
      </div>
    </div>
  );
}
