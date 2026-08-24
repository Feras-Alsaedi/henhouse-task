import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../app.js";
import { prisma } from "../lib/prisma.js";

let app: FastifyInstance;

async function resetDb() {
  await prisma.application.deleteMany();
  await prisma.candidate.deleteMany();
}

beforeAll(async () => {
  app = await buildApp();
  await app.ready();
});

afterAll(async () => {
  await resetDb();
  await app.close();
  await prisma.$disconnect();
});

beforeEach(async () => {
  await resetDb();
});

describe("POST /api/candidates", () => {
  it("returns 201 on valid body", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/candidates",
      payload: {
        name: "Alice Tester",
        email: "alice.tester@example.com",
        location: "London",
      },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.email).toBe("alice.tester@example.com");
    expect(body.id).toBeTruthy();
  });

  it("returns 400 on invalid body", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/candidates",
      payload: { name: "", email: "bad" },
    });
    expect(res.statusCode).toBe(400);
  });

  it("returns 409 on duplicate email", async () => {
    await app.inject({
      method: "POST",
      url: "/api/candidates",
      payload: { name: "Alice", email: "dup@example.com" },
    });
    const res = await app.inject({
      method: "POST",
      url: "/api/candidates",
      payload: { name: "Alice 2", email: "dup@example.com" },
    });
    expect(res.statusCode).toBe(409);
  });
});

describe("GET /api/candidates", () => {
  it("returns paginated list and filters by name search", async () => {
    await app.inject({
      method: "POST",
      url: "/api/candidates",
      payload: { name: "Alice Johnson", email: "alice.j@example.com" },
    });
    await app.inject({
      method: "POST",
      url: "/api/candidates",
      payload: { name: "Bob Smith", email: "bob@example.com" },
    });

    const list = await app.inject({
      method: "GET",
      url: "/api/candidates?page=1&pageSize=10",
    });
    expect(list.statusCode).toBe(200);
    expect(list.json().meta.total).toBe(2);

    const search = await app.inject({
      method: "GET",
      url: "/api/candidates?search=Alice",
    });
    expect(search.statusCode).toBe(200);
    expect(search.json().data).toHaveLength(1);
    expect(search.json().data[0].name).toContain("Alice");
  });
});

describe("GET /api/applications search", () => {
  it("finds applications by candidate name via join", async () => {
    const candidateRes = await app.inject({
      method: "POST",
      url: "/api/candidates",
      payload: { name: "Alice Rivera", email: "alice.rivera@example.com" },
    });
    const candidate = candidateRes.json();

    await app.inject({
      method: "POST",
      url: "/api/applications",
      payload: {
        candidate_id: candidate.id,
        job_title: "Platform Engineer",
        company: "Helix Cloud",
        applied_at: "2026-03-01",
      },
    });

    const other = await app.inject({
      method: "POST",
      url: "/api/candidates",
      payload: { name: "Bob Other", email: "bob.other@example.com" },
    });
    await app.inject({
      method: "POST",
      url: "/api/applications",
      payload: {
        candidate_id: other.json().id,
        job_title: "Designer",
        company: "Canvas",
        applied_at: "2026-03-02",
      },
    });

    const res = await app.inject({
      method: "GET",
      url: "/api/applications?search=Alice",
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().data).toHaveLength(1);
    expect(res.json().data[0].candidate.name).toBe("Alice Rivera");
  });
});

describe("POST /api/applications", () => {
  it("returns 201 with valid candidate_id", async () => {
    const candidate = (
      await app.inject({
        method: "POST",
        url: "/api/candidates",
        payload: { name: "Cand", email: "cand@example.com" },
      })
    ).json();

    const res = await app.inject({
      method: "POST",
      url: "/api/applications",
      payload: {
        candidate_id: candidate.id,
        job_title: "Engineer",
        company: "Acme",
        applied_at: "2026-01-10",
      },
    });
    expect(res.statusCode).toBe(201);
  });

  it("returns 400 with missing required fields", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/applications",
      payload: { job_title: "Engineer" },
    });
    expect(res.statusCode).toBe(400);
  });

  it("returns 404 with unknown candidate_id", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/applications",
      payload: {
        candidate_id: "550e8400-e29b-41d4-a716-446655440000",
        job_title: "Engineer",
        company: "Acme",
        applied_at: "2026-01-10",
      },
    });
    expect(res.statusCode).toBe(404);
  });
});

describe("PATCH /api/applications/:id", () => {
  it("returns 200 on valid update and 404 on unknown id", async () => {
    const candidate = (
      await app.inject({
        method: "POST",
        url: "/api/candidates",
        payload: { name: "Patch Me", email: "patch@example.com" },
      })
    ).json();

    const created = (
      await app.inject({
        method: "POST",
        url: "/api/applications",
        payload: {
          candidate_id: candidate.id,
          job_title: "Engineer",
          company: "Acme",
          applied_at: "2026-01-10",
        },
      })
    ).json();

    const ok = await app.inject({
      method: "PATCH",
      url: `/api/applications/${created.id}`,
      payload: { status: "interview" },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().status).toBe("interview");

    const missing = await app.inject({
      method: "PATCH",
      url: "/api/applications/550e8400-e29b-41d4-a716-446655440000",
      payload: { status: "offer" },
    });
    expect(missing.statusCode).toBe(404);
  });
});

describe("GET /api/dashboard", () => {
  it("returns all required metric fields with correct types", async () => {
    const candidate = (
      await app.inject({
        method: "POST",
        url: "/api/candidates",
        payload: { name: "Dash", email: "dash@example.com" },
      })
    ).json();

    await app.inject({
      method: "POST",
      url: "/api/applications",
      payload: {
        candidate_id: candidate.id,
        job_title: "Engineer",
        company: "Acme",
        status: "hired",
        applied_at: "2026-02-01",
      },
    });

    const res = await app.inject({ method: "GET", url: "/api/dashboard" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(typeof body.total_candidates).toBe("number");
    expect(typeof body.total_applications).toBe("number");
    expect(Array.isArray(body.applications_by_status)).toBe(true);
    expect(typeof body.hired_this_month).toBe("number");
    expect(typeof body.rejection_rate).toBe("number");
    expect(Array.isArray(body.latest_applications)).toBe(true);
    expect(Array.isArray(body.applications_per_week)).toBe(true);
    expect(body.total_candidates).toBe(1);
    expect(body.total_applications).toBe(1);
  });
});
