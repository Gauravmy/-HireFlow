import { describe, expect, it } from "vitest";
import { canTransition, normalizeCsvRow, suggestCsvMapping } from "./domain.js";

describe("CSV cleaning", () => {
  it("maps common headings, trims values, normalizes names and email, and reads numeric text", () => {
    const row = normalizeCsvRow(
      {
        candidate_name: "  aNANYA   sharma ",
        email_address: " ANANYA@EXAMPLE.TEST ",
        experience: "3 years",
        notice_period: "14 days",
        skill_set: "React, Node.js",
      },
      0,
    );
    expect(row).toMatchObject({
      row: 2,
      fullName: "ANANYA Sharma",
      email: "ananya@example.test",
      experienceYears: 3,
      noticePeriodDays: 14,
      skills: "React, Node.js",
      errors: [],
    });
  });
  it("flags missing names and malformed emails without inventing values", () => {
    const row = normalizeCsvRow({ name: " ", email: "not an email" }, 3);
    expect(row.row).toBe(5);
    expect(row.fullName).toBe("");
    expect(row.errors).toEqual([
      "Name is required",
      "Valid email is required",
      "Valid experience in years is required",
    ]);
  });
  it("keeps omitted optional values empty", () => {
    expect(
      normalizeCsvRow(
        { name: "Riya Rao", email: "riya@example.test", experience_years: "0" },
        0,
      ),
    ).toMatchObject({ skills: "", experienceYears: 0, noticePeriodDays: null });
  });
});

describe("CSV mapping and stage cleaning", () => {
  it("suggests aliases but supports explicit mapping corrections", () => {
    const mapping = suggestCsvMapping(["candidate_name", "contact", "years"]);
    expect(mapping.fullName).toBe("candidate_name");
    expect(
      normalizeCsvRow(
        {
          candidate_name: "  JORDAN LEE ",
          contact: "JORDAN@EXAMPLE.TEST",
          years: "4 years",
        },
        0,
        {
          fullName: "candidate_name",
          email: "contact",
          experienceYears: "years",
        },
      ),
    ).toMatchObject({
      fullName: "JORDAN LEE",
      email: "jordan@example.test",
      experienceYears: 4,
      errors: [],
    });
  });
  it("normalizes recognized stage aliases and flags unknown values", () => {
    expect(
      normalizeCsvRow(
        {
          name: "Sam Lee",
          email: "sam@example.test",
          experience: "3",
          stage: "interviewing",
        },
        0,
      ).hiringStage,
    ).toBe("INTERVIEW");
    expect(
      normalizeCsvRow(
        {
          name: "Sam Lee",
          email: "sam@example.test",
          experience: "3",
          stage: "maybe",
        },
        0,
      ).errors,
    ).toContain("Unrecognized stage: maybe");
  });
});
describe("hiring stage permissions", () => {
  it("allows only forward transitions in the normal recruiter path", () => {
    expect(canTransition("SCREENING", "SHORTLISTED")).toBe(true);
    expect(canTransition("SCREENING", "INTERVIEW")).toBe(false);
    expect(canTransition("OFFER", "HIRED")).toBe(true);
    expect(canTransition("APPLIED", "REJECTED")).toBe(false);
  });
});
