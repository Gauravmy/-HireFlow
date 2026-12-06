import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { app } from "./index.js";
import { randomUUID } from "node:crypto";

const db = new PrismaClient();
const recruiter = request.agent(app),
  viewer = request.agent(app),
  admin = request.agent(app);
const email = `api-test+${randomUUID()}@example.test`;
const newUserEmail = `api-user+${randomUUID()}@example.test`;
let candidateId = "";
let linkedJobId = "";
let createdUserId = "";
let conversationId = "";
const csv = Buffer.from(
  "candidate_name,email,experience,skill_set,stage,notice_period\n  test csv person ,csv-person@example.test,2 years,React,interviewing,14 days\n",
);

beforeAll(async () => {
  const accounts = [
    [recruiter, "recruiter@hireflow.demo", "recruiter123"],
    [viewer, "viewer@hireflow.demo", "viewer123"],
    [admin, "admin@hireflow.demo", "admin123"],
  ] as const;
  for (const [agent, user, password] of accounts) {
    const response = await agent
      .post("/api/auth/login")
      .send({ email: user, password });
    expect(response.status).toBe(200);
  }
});
afterAll(async () => {
  if (conversationId)
    await db.conversation.deleteMany({ where: { id: conversationId } });
  if (createdUserId) await db.user.deleteMany({ where: { id: createdUserId } });
  if (candidateId) {
    await db.pendingAction.deleteMany({
      where: { payload: { contains: candidateId } },
    });
    await db.candidate.deleteMany({ where: { id: candidateId } });
  }
  await db.candidate.deleteMany({
    where: { email: { contains: "api-test+" } },
  });
  if (linkedJobId) await db.job.deleteMany({ where: { id: linkedJobId } });
  await db.$disconnect();
});

describe("recruitment API integration", () => {
  it("requires login and prevents Viewers from writing candidate records", async () => {
    expect((await request(app).get("/api/candidates")).status).toBe(401);
    expect((await viewer.get("/api/candidates")).status).toBe(200);
    expect(
      (
        await viewer.post("/api/candidates").send({
          fullName: "Blocked Person",
          email,
          experienceYears: 1,
          skills: "",
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await recruiter
          .post("/api/candidates")
          .set("Origin", "http://192.168.31.175:5174")
          .send({
            fullName: "Allowed LAN Person",
            email: `api-test+lan-${randomUUID()}@example.test`,
            experienceYears: 1,
            skills: "",
          })
      ).status,
    ).toBe(201);
    expect(
      (
        await recruiter
          .post("/api/candidates")
          .set("Origin", "https://untrusted.example")
          .send({
            fullName: "Cross Origin Person",
            email: `cross-origin-${randomUUID()}@example.test`,
            experienceYears: 1,
            skills: "",
          })
      ).status,
    ).toBe(403);
  });
  it("restricts user management to Admin and returns no password hashes", async () => {
    expect((await viewer.get("/api/users")).status).toBe(403);
    const created = await admin.post("/api/users").send({
      name: "API Added Viewer",
      email: newUserEmail,
      password: "temporary-pass-123",
      role: "VIEWER",
    });
    expect(created.status).toBe(201);
    createdUserId = created.body.id;
    expect(created.body).not.toHaveProperty("passwordHash");
    expect(
      (
        await recruiter.post("/api/users").send({
          name: "Blocked User",
          email: `blocked-${randomUUID()}@example.test`,
          password: "temporary-pass-123",
          role: "VIEWER",
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await admin
          .put(`/api/users/${createdUserId}/role`)
          .send({ role: "RECRUITER" })
      ).body.role,
    ).toBe("RECRUITER");
    const adminUser = await db.user.findUnique({
      where: { email: "admin@hireflow.demo" },
    });
    expect(
      (
        await admin
          .put(`/api/users/${adminUser!.id}/role`)
          .send({ role: "VIEWER" })
      ).status,
    ).toBe(400);
  });
  it("persists assistant conversations and scopes history to its owner", async () => {
    const owner = request.agent(app);
    const login = await owner.post("/api/auth/login").send({
      email: newUserEmail,
      password: "temporary-pass-123",
    });
    expect(login.status).toBe(200);
    const response = await owner
      .post("/api/assistant")
      .send({ message: "Show interview candidates" });
    expect(response.status).toBe(200);
    conversationId = response.body.conversationId;
    expect(conversationId).toBeTruthy();
    const history = await owner.get("/api/conversations");
    expect(history.status).toBe(200);
    expect(history.body[0].id).toBe(conversationId);
    expect(history.body[0].messages.map((item: any) => item.role)).toEqual([
      "user",
      "assistant",
    ]);
    expect((await recruiter.get("/api/conversations")).body).toEqual([]);
    expect(
      (
        await recruiter
          .post("/api/assistant")
          .send({ message: "Hello", conversationId })
      ).status,
    ).toBe(404);
  });
  it("requires explicit second-person approval and preserves rejected proposals", async () => {
    const job = await admin.post("/api/jobs").send({
      title: `API Integration ${randomUUID()}`,
      department: "Engineering",
      location: "Remote",
      employmentType: "Full-time",
      description: "A test role for API integration coverage.",
      requiredSkills: "TypeScript",
    });
    expect(job.status).toBe(201);
    linkedJobId = job.body.id;
    const created = await recruiter.post("/api/candidates").send({
      fullName: "API Test Candidate",
      email,
      currentRole: "Engineer",
      experienceYears: 3,
      skills: "React",
      noticePeriodDays: 10,
      jobId: linkedJobId,
    });
    expect(created.status).toBe(201);
    candidateId = created.body.id;
    const jobsWithCandidates = await admin.get("/api/jobs");
    expect(
      jobsWithCandidates.body
        .find((item: any) => item.id === linkedJobId)
        .candidates.map((person: any) => person.id),
    ).toContain(candidateId);
    expect((await admin.delete(`/api/jobs/${linkedJobId}`)).status).toBe(409);
    expect(
      (await admin.put(`/api/jobs/${linkedJobId}`).send({ status: "CLOSED" }))
        .status,
    ).toBe(200);
    const editedJob = await admin
      .put(`/api/jobs/${linkedJobId}`)
      .send({ title: "API Integration Edited" });
    expect(editedJob.body.title).toBe("API Integration Edited");
    const editedCandidate = await recruiter
      .put(`/api/candidates/${candidateId}`)
      .send({
        currentRole: "Senior Engineer",
        notes: "Reviewed in API test",
        expectedSalary: 150000,
        availableFrom: "2027-01-15T00:00:00.000Z",
      });
    expect(editedCandidate.body).toMatchObject({
      currentRole: "Senior Engineer",
      notes: "Reviewed in API test",
      expectedSalary: 150000,
      availableFrom: "2027-01-15T00:00:00.000Z",
    });
    const proposal = await recruiter
      .post("/api/actions")
      .send({ type: "STAGE_CHANGE", candidateId, value: "SCREENING" });
    expect(proposal.status).toBe(201);
    expect(
      (
        await recruiter
          .post(`/api/actions/${proposal.body.action.id}/decision`)
          .send({ decision: "APPROVE" })
      ).status,
    ).toBe(403);
    expect(
      (
        await admin
          .post(`/api/actions/${proposal.body.action.id}/decision`)
          .send({ decision: "APPROVE" })
      ).status,
    ).toBe(200);
    expect(
      (
        await admin
          .post(`/api/actions/${proposal.body.action.id}/decision`)
          .send({ decision: "APPROVE" })
      ).status,
    ).toBe(409);
    expect(
      (await recruiter.get(`/api/candidates/${candidateId}`)).body.hiringStage,
    ).toBe("SCREENING");
    const rejected = await recruiter
      .post("/api/actions")
      .send({ type: "STAGE_CHANGE", candidateId, value: "SHORTLISTED" });
    expect(rejected.status).toBe(201);
    expect(
      (
        await admin
          .post(`/api/actions/${rejected.body.action.id}/decision`)
          .send({ decision: "REJECT" })
      ).body.status,
    ).toBe("REJECTED");
    expect(
      (await recruiter.get(`/api/candidates/${candidateId}`)).body.hiringStage,
    ).toBe("SCREENING");
    const stale = await recruiter
      .post("/api/actions")
      .send({ type: "STAGE_CHANGE", candidateId, value: "SHORTLISTED" });
    expect(stale.status).toBe(201);
    expect(
      (
        await admin
          .post(`/api/candidates/${candidateId}/stage`)
          .send({ stage: "INTERVIEW" })
      ).status,
    ).toBe(200);
    expect(
      (
        await admin
          .post(`/api/actions/${stale.body.action.id}/decision`)
          .send({ decision: "APPROVE" })
      ).status,
    ).toBe(409);
    const expired = await recruiter
      .post("/api/actions")
      .send({ type: "STAGE_CHANGE", candidateId, value: "OFFER" });
    await db.pendingAction.update({
      where: { id: expired.body.action.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(
      (
        await admin
          .post(`/api/actions/${expired.body.action.id}/decision`)
          .send({ decision: "APPROVE" })
      ).status,
    ).toBe(410);
    expect(
      (
        await recruiter
          .post("/api/actions")
          .send({ type: "NOTICE_UPDATE", candidateId, value: -1 })
      ).status,
    ).toBe(400);
    expect(
      (
        await viewer
          .post(`/api/candidates/${candidateId}/stage`)
          .send({ stage: "INTERVIEW" })
      ).status,
    ).toBe(403);
    const archived = await recruiter.post(
      `/api/candidates/${candidateId}/archive`,
    );
    expect(archived.body.archived).toBe(true);
    expect(
      (await recruiter.get("/api/candidates")).body.some(
        (person: any) => person.id === candidateId,
      ),
    ).toBe(false);
  });
  it("supports corrected CSV mappings, normalization, and explicit import confirmation", async () => {
    const suggested = await recruiter
      .post("/api/imports/preview")
      .attach("file", csv, { filename: "messy.csv", contentType: "text/csv" });
    expect(suggested.status).toBe(200);
    expect(suggested.body.valid).toBe(1);
    expect(suggested.body.mapping.fullName).toBe("candidate_name");
    const mapping = {
      ...suggested.body.mapping,
      email: "email",
      experienceYears: "experience",
      skills: "skill_set",
      hiringStage: "stage",
      noticePeriodDays: "notice_period",
    };
    const reviewed = await recruiter
      .post("/api/imports/preview")
      .field("mapping", JSON.stringify(mapping))
      .attach("file", csv, { filename: "messy.csv", contentType: "text/csv" });
    expect(reviewed.status).toBe(200);
    expect(reviewed.body.valid).toBe(1);
    expect(reviewed.body.rows[0]).toMatchObject({
      fullName: "Test Csv Person",
      email: "csv-person@example.test",
      experienceYears: 2,
      hiringStage: "INTERVIEW",
      noticePeriodDays: 14,
    });
    const imported = await recruiter.post("/api/imports/commit").send({
      filename: "messy.csv",
      rows: reviewed.body.rows
        .filter((row: any) => !row.errors.length)
        .map(({ original, ...row }: any) => row),
    });
    expect(imported.status).toBe(200);
    expect(imported.body.imported).toBe(1);
    expect(
      (
        await db.candidate.findUnique({
          where: { email: "csv-person@example.test" },
        })
      )?.hiringStage,
    ).toBe("INTERVIEW");
    const duplicate = await recruiter
      .post("/api/imports/preview")
      .attach("file", csv, { filename: "messy.csv", contentType: "text/csv" });
    expect(duplicate.body.invalid).toBe(1);
    await db.candidate.delete({ where: { email: "csv-person@example.test" } });
  });
});
