import { describe, expect, it } from "vitest";
import {
  ApplicationCreateSchema,
  ApplicationStatusEnum,
  CandidateCreateSchema,
} from "./schemas.js";

describe("CandidateCreateSchema", () => {
  it("accepts a valid candidate", () => {
    const result = CandidateCreateSchema.safeParse({
      name: "Alice Johnson",
      email: "alice@example.com",
      phone: "+1 555 0100",
      location: "Berlin",
      linkedin_url: "https://linkedin.com/in/alice",
      notes: "Strong systems thinker",
      preferred_contact: "email",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing name", () => {
    const result = CandidateCreateSchema.safeParse({
      name: "",
      email: "alice@example.com",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Name is required");
    }
  });

  it("rejects invalid email", () => {
    const result = CandidateCreateSchema.safeParse({
      name: "Alice",
      email: "not-an-email",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Valid email is required");
    }
  });

  it("rejects invalid linkedin URL", () => {
    const result = CandidateCreateSchema.safeParse({
      name: "Alice",
      email: "alice@example.com",
      linkedin_url: "not-a-url",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.message === "Must be a valid URL")).toBe(
        true,
      );
    }
  });
});

describe("ApplicationCreateSchema", () => {
  it("accepts a valid application", () => {
    const result = ApplicationCreateSchema.safeParse({
      candidate_id: "550e8400-e29b-41d4-a716-446655440000",
      job_title: "Senior Engineer",
      company: "Acme",
      status: "applied",
      applied_at: "2026-01-15",
      salary_expectation: 120000,
      source: "LinkedIn",
      priority: "high",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing job title", () => {
    const result = ApplicationCreateSchema.safeParse({
      candidate_id: "550e8400-e29b-41d4-a716-446655440000",
      job_title: "",
      company: "Acme",
      applied_at: "2026-01-15",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Job title is required");
    }
  });

  it("rejects invalid applied_at format", () => {
    const result = ApplicationCreateSchema.safeParse({
      candidate_id: "550e8400-e29b-41d4-a716-446655440000",
      job_title: "Engineer",
      company: "Acme",
      applied_at: "15/01/2026",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "applied_at must be YYYY-MM-DD",
      );
    }
  });

  it("rejects invalid status", () => {
    const result = ApplicationStatusEnum.safeParse("pending");
    expect(result.success).toBe(false);
  });
});
