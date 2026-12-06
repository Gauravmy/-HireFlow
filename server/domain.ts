export type Stage =
  | "APPLIED"
  | "SCREENING"
  | "SHORTLISTED"
  | "INTERVIEW"
  | "OFFER"
  | "HIRED"
  | "REJECTED";
const transitions: Record<string, readonly string[]> = {
  APPLIED: ["SCREENING"],
  SCREENING: ["SHORTLISTED"],
  SHORTLISTED: ["INTERVIEW"],
  INTERVIEW: ["OFFER"],
  OFFER: ["HIRED"],
};
export const canTransition = (from: string, to: string): boolean =>
  transitions[from]?.includes(to) ?? false;
export const csvFields = [
  "fullName",
  "email",
  "phone",
  "currentRole",
  "skills",
  "experienceYears",
  "location",
  "noticePeriodDays",
  "hiringStage",
] as const;
export type CsvField = (typeof csvFields)[number];
export type CsvMapping = Partial<Record<CsvField, string>>;
export const csvAliases: Record<CsvField, string[]> = {
  fullName: [
    "full_name",
    "name",
    "candidate_name",
    "candidate",
    "applicant_name",
  ],
  email: ["email", "email_address", "candidate_email"],
  phone: ["phone", "phone_number", "mobile", "mobile_number"],
  currentRole: ["current_role", "role", "job_title", "designation"],
  skills: ["skills", "skill_set", "technical_skills"],
  experienceYears: [
    "experience_years",
    "experience",
    "years_experience",
    "years_of_experience",
  ],
  location: ["location", "city", "candidate_location"],
  noticePeriodDays: [
    "notice_period_days",
    "notice_period",
    "notice",
    "np_days",
  ],
  hiringStage: ["hiring_stage", "stage", "status", "pipeline_stage"],
};
export function suggestCsvMapping(headers: string[]): CsvMapping {
  const mapping: CsvMapping = {};
  for (const field of csvFields) {
    const found = headers.find((header) => csvAliases[field].includes(header));
    if (found) mapping[field] = found;
  }
  return mapping;
}
export type CsvCandidateRow = {
  row: number;
  fullName: string;
  email: string;
  phone: string | null;
  currentRole: string | null;
  skills: string;
  experienceYears: number;
  location: string | null;
  noticePeriodDays: number | null;
  hiringStage: Stage | null;
  originalStage: string;
  errors: string[];
  duplicate: boolean;
  original: Record<string, string>;
};
const stageAliases: Record<string, Stage> = {
  applied: "APPLIED",
  application: "APPLIED",
  new: "APPLIED",
  screening: "SCREENING",
  screen: "SCREENING",
  shortlisted: "SHORTLISTED",
  shortlist: "SHORTLISTED",
  interview: "INTERVIEW",
  interviewing: "INTERVIEW",
  offer: "OFFER",
  offered: "OFFER",
  hired: "HIRED",
  accepted: "HIRED",
  rejected: "REJECTED",
  declined: "REJECTED",
};
export function normalizeCsvRow(
  row: Record<string, string>,
  index: number,
  mapping?: CsvMapping,
): CsvCandidateRow {
  const get = (field: CsvField, ...aliases: string[]) => {
    const column = mapping ? mapping[field] : undefined;
    if (mapping) return column ? String(row[column] || "").trim() : "";
    const key = Object.keys(row).find((candidate) =>
      aliases.includes(candidate),
    );
    return key ? String(row[key] || "").trim() : "";
  };
  const nameRaw = get("fullName", ...csvAliases.fullName),
    fullName = nameRaw
      .replace(/\s+/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  const email = get("email", ...csvAliases.email).toLowerCase(),
    phone = get("phone", ...csvAliases.phone),
    currentRole = get("currentRole", ...csvAliases.currentRole),
    skills = get("skills", ...csvAliases.skills),
    location = get("location", ...csvAliases.location);
  const experienceRaw = get("experienceYears", ...csvAliases.experienceYears),
    experience = Number.parseFloat(experienceRaw.replace(/[^\d.]/g, ""));
  const noticeRaw = get("noticePeriodDays", ...csvAliases.noticePeriodDays),
    notice = Number.parseInt(noticeRaw.replace(/[^\d-]/g, ""), 10);
  const originalStage = get("hiringStage", ...csvAliases.hiringStage),
    stageKey = originalStage
      .toLowerCase()
      .trim()
      .replace(/[\s-]+/g, "_"),
    hiringStage = originalStage ? stageAliases[stageKey] || null : null;
  const errors: string[] = [];
  if (fullName.length < 2) errors.push("Name is required");
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.push("Valid email is required");
  if (
    !experienceRaw ||
    !Number.isFinite(experience) ||
    experience < 0 ||
    experience > 80
  )
    errors.push("Valid experience in years is required");
  if (noticeRaw && (!Number.isInteger(notice) || notice < 0 || notice > 365))
    errors.push("Notice period must be between 0 and 365 days");
  if (originalStage && !hiringStage)
    errors.push(`Unrecognized stage: ${originalStage}`);
  if (mapping?.hiringStage && !originalStage)
    errors.push("Hiring stage is required");
  return {
    row: index + 2,
    fullName,
    email,
    phone: phone || null,
    currentRole: currentRole || null,
    skills,
    experienceYears: Number.isFinite(experience) ? experience : 0,
    location: location || null,
    noticePeriodDays: Number.isFinite(notice) ? notice : null,
    hiringStage,
    originalStage,
    errors,
    duplicate: false,
    original: { ...row },
  };
}
