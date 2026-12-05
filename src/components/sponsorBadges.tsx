import type { SponsorTier, SponsorStatus } from "../lib/sponsors";

const TIER_TONE: Record<SponsorTier, string> = {
  platinum: "badge-neutral",
  gold: "badge-warning",
  silver: "tier-silver",
  bronze: "tier-bronze",
  partner: "badge-primary",
  "in-kind": "badge-info",
  lead: "badge-outline",
};

const STATUS_TONE: Record<SponsorStatus, string> = {
  lead: "badge-outline",
  pending: "badge-warning",
  active: "badge-success",
  lost: "badge-error",
};

function tierLabel(tier: SponsorTier): string {
  return tier.charAt(0).toUpperCase() + tier.slice(1);
}

function statusLabel(status: SponsorStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function TierBadge({ tier }: { tier: SponsorTier }) {
  return (
    <span className={"badge badge-sm " + TIER_TONE[tier]}>
      {tierLabel(tier)}
    </span>
  );
}

export function StatusBadge({ status }: { status: SponsorStatus }) {
  return (
    <span className={"badge badge-sm " + STATUS_TONE[status]}>
      {statusLabel(status)}
    </span>
  );
}
