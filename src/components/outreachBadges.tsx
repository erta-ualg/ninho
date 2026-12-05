import type { OutreachStage, OutreachOutcome } from "../lib/outreach";

const STAGE_TONE: Record<OutreachStage, string> = {
  lead: "badge-outline",
  contacted: "badge-info",
  contact_again: "badge-warning",
  signed: "badge-success",
  closed: "badge-neutral",
  lost: "badge-error",
};

const OUTCOME_TONE: Record<OutreachOutcome, string> = {
  waiting: "badge-warning",
  rejected: "badge-error",
  ignored: "badge-ghost",
  signed: "badge-success",
};

const STAGE_LABEL_OVERRIDES: Partial<Record<OutreachStage, string>> = {
  contact_again: "Try again",
};

function label(value: string): string {
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function StageBadge({ stage }: { stage: OutreachStage }) {
  return (
    <span className={"badge badge-sm " + STAGE_TONE[stage]}>
      {STAGE_LABEL_OVERRIDES[stage] ?? label(stage)}
    </span>
  );
}

export function OutcomeBadge({
  outcome,
  stage,
}: {
  outcome: OutreachOutcome;
  stage?: OutreachStage;
}) {
  if (stage === "lead" && outcome === "waiting") {
    return <span className="badge badge-sm badge-ghost">Uncontacted</span>;
  }
  return (
    <span className={"badge badge-sm " + OUTCOME_TONE[outcome]}>
      {label(outcome)}
    </span>
  );
}
