/**
 * Returns `url` only if it is safe to put in an `<a href>`, else `undefined`.
 * Stored URLs (telemetryUrl, repo.url, asset.url, content links, …) are
 * team-writable free text; a `javascript:` or `data:` value there executes on
 * click. Relative paths (e.g. "runs/2026/x.telemetry") are legitimate here
 * and carry no scheme, so this blocks known-dangerous schemes rather than
 * allow-listing http(s) only.
 *
 * Browsers strip TAB/LF/CR and leading/trailing C0-control-or-space before
 * reading the scheme, so a naive `^javascript:` regex is bypassable with
 * e.g. "java\tscript:..." — this normalizes the same way first.
 */
export function safeHref(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const stripped = url.replace(/[\t\n\r]/g, "");
  // eslint-disable-next-line no-control-regex -- stripping C0 controls is the point, see comment above
  const normalized = stripped.replace(/^[\x00-\x20]+|[\x00-\x20]+$/g, "");
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/
    .exec(normalized)?.[1]
    .toLowerCase();
  if (!scheme) return url;
  return scheme === "http" || scheme === "https" ? url : undefined;
}
