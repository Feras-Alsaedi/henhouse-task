import {
  CandidateCreateSchema,
  CandidateListQuerySchema,
  CandidateListResponseSchema,
  CandidateSchema,
  CandidateUpdateSchema,
  ErrorResponseSchema,
  IdParamsSchema,
} from "@candidate-tracker/shared";
import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { buildPaginationMeta, serializeCandidate } from "../lib/serialize.js";

const notDeleted = { deleted_at: null };

export const candidatesRoutes: FastifyPluginAsync = async (app) => {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/candidates",
    {
      schema: {
        querystring: CandidateListQuerySchema,
        response: {
          200: CandidateListResponseSchema,
        },
      },
    },
    async (request) => {
      const { page, pageSize, search } = request.query;
      const term = search.trim();

      const where = {
        ...notDeleted,
        ...(term
          ? {
              OR: [
                { name: { contains: term, mode: "insensitive" as const } },
                { email: { contains: term, mode: "insensitive" as const } },
                { location: { contains: term, mode: "insensitive" as const } },
                { phone: { contains: term, mode: "insensitive" as const } },
              ],
            }
          : {}),
      };

      const [total, rows] = await Promise.all([
        prisma.candidate.count({ where }),
        prisma.candidate.findMany({
          where,
          orderBy: { created_at: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
      ]);

      return {
        data: rows.map(serializeCandidate),
        meta: buildPaginationMeta(page, pageSize, total),
      };
    },
  );

  r.get(
    "/candidates/:id",
    {
      schema: {
        params: IdParamsSchema,
        response: {
          200: CandidateSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const candidate = await prisma.candidate.findFirst({
        where: { id: request.params.id, ...notDeleted },
      });
      if (!candidate) {
        throw new AppError(404, "Candidate not found");
      }
      return serializeCandidate(candidate);
    },
  );

  r.post(
    "/candidates",
    {
      schema: {
        body: CandidateCreateSchema,
        response: {
          201: CandidateSchema,
          400: ErrorResponseSchema,
          409: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const existing = await prisma.candidate.findFirst({
        where: {
          email: { equals: request.body.email, mode: "insensitive" },
          ...notDeleted,
        },
      });
      if (existing) {
        throw new AppError(409, "A candidate with this email already exists");
      }

      const created = await prisma.candidate.create({
        data: {
          name: request.body.name,
          email: request.body.email.toLowerCase(),
          phone: request.body.phone ?? null,
          location: request.body.location ?? null,
          linkedin_url: request.body.linkedin_url ?? null,
          notes: request.body.notes ?? null,
          preferred_contact: request.body.preferred_contact ?? "email",
        },
      });

      return reply.status(201).send(serializeCandidate(created));
    },
  );

  r.patch(
    "/candidates/:id",
    {
      schema: {
        params: IdParamsSchema,
        body: CandidateUpdateSchema,
        response: {
          200: CandidateSchema,
          404: ErrorResponseSchema,
          409: ErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const existing = await prisma.candidate.findFirst({
        where: { id: request.params.id, ...notDeleted },
      });
      if (!existing) {
        throw new AppError(404, "Candidate not found");
      }

      if (request.body.email) {
        const clash = await prisma.candidate.findFirst({
          where: {
            email: { equals: request.body.email, mode: "insensitive" },
            id: { not: existing.id },
            ...notDeleted,
          },
        });
        if (clash) {
          throw new AppError(409, "A candidate with this email already exists");
        }
      }

      const updated = await prisma.candidate.update({
        where: { id: existing.id },
        data: {
          ...(request.body.name !== undefined ? { name: request.body.name } : {}),
          ...(request.body.email !== undefined
            ? { email: request.body.email.toLowerCase() }
            : {}),
          ...(request.body.phone !== undefined
            ? { phone: request.body.phone ?? null }
            : {}),
          ...(request.body.location !== undefined
            ? { location: request.body.location ?? null }
            : {}),
          ...(request.body.linkedin_url !== undefined
            ? { linkedin_url: request.body.linkedin_url ?? null }
            : {}),
          ...(request.body.notes !== undefined
            ? { notes: request.body.notes ?? null }
            : {}),
          ...(request.body.preferred_contact !== undefined
            ? { preferred_contact: request.body.preferred_contact }
            : {}),
        },
      });

      return serializeCandidate(updated);
    },
  );

  r.delete(
    "/candidates/:id",
    {
      schema: {
        params: IdParamsSchema,
        response: {
          200: z.object({ success: z.literal(true) }),
          404: ErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const existing = await prisma.candidate.findFirst({
        where: { id: request.params.id, ...notDeleted },
      });
      if (!existing) {
        throw new AppError(404, "Candidate not found");
      }

      await prisma.candidate.update({
        where: { id: existing.id },
        data: { deleted_at: new Date() },
      });

      return { success: true as const };
    },
  );
};
