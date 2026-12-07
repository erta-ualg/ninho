/**
 * Leadership roles are additive to a user's primary `department`.
 *
 * Stored on `users/{lowercase_email}.leadership`. Legacy users whose
 * `department` is `teamleader`, `mechtechdir`, or `electechdir` keep their
 * existing access without a data migration.
 */
export type LeadershipRole =
  "teamleader" | "departmentleader" | "technicaldirector";

export const LEADERSHIP_ROLES: LeadershipRole[] = [
  "teamleader",
  "departmentleader",
  "technicaldirector",
];

export interface LeadershipProfile {
  department: string;
  leadership: LeadershipRole[];
}

const LEGACY_DEPARTMENT_ROLES: Record<string, LeadershipRole[]> = {
  teamleader: ["teamleader"],
  mechtechdir: ["technicaldirector"],
  electechdir: ["technicaldirector"],
};

export function isLeadershipRole(value: unknown): value is LeadershipRole {
  return (
    typeof value === "string" &&
    LEADERSHIP_ROLES.includes(value as LeadershipRole)
  );
}

/** Normalize a stored leadership value, folding in legacy department roles. */
export function normalizeLeadership(
  department: string,
  raw: unknown,
): LeadershipRole[] {
  const explicit = Array.isArray(raw) ? raw.filter(isLeadershipRole) : [];
  const legacy = Object.hasOwn(LEGACY_DEPARTMENT_ROLES, department)
    ? LEGACY_DEPARTMENT_ROLES[department]
    : [];
  return [...new Set([...explicit, ...legacy])];
}

export function hasLeadership(
  profile: LeadershipProfile,
  role: LeadershipRole,
): boolean {
  return profile.leadership.includes(role);
}

export function isTeamLeader(profile: LeadershipProfile): boolean {
  return hasLeadership(profile, "teamleader");
}

/** A department leader leads their primary department unless `department` is given.
 *  `department` is the stored department key (e.g. "dynamics"), not a page key. */
export function isDepartmentLeader(
  profile: LeadershipProfile,
  department?: string,
): boolean {
  return (
    hasLeadership(profile, "departmentleader") &&
    (department === undefined || profile.department === department)
  );
}

export function isTechnicalDirector(profile: LeadershipProfile): boolean {
  return hasLeadership(profile, "technicaldirector");
}

export function isLeader(profile: LeadershipProfile): boolean {
  return (
    isTeamLeader(profile) ||
    isDepartmentLeader(profile) ||
    isTechnicalDirector(profile)
  );
}
