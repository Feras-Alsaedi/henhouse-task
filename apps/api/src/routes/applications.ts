import {
  ApplicationCreateSchema,
  ApplicationListQuerySchema,
  ApplicationListResponseSchema,
  ApplicationSchema,
  ApplicationUpdateSchema,
  ErrorResponseSchema,
  IdParamsSchema,
} from "@candidate-tracker/shared";
import type { Prisma } from "@prisma/client";
import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import {
  buildPaginationMeta,
  serializeApplication,
} from "../lib/serialize.js";

const candidateInclude = {
  candidate: {
    select: {
      id: true,
      name: true,
      email: true,
      location: true,
    },
  },
} as const;

export const applicationsRoutes: FastifyPluginAsync = async (app) => {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/applications",
    {
      schema: {
        querystring: ApplicationListQuerySchema,
        response: {
          200: ApplicationListResponseSchema,
        },
      },
    },
    async (request) => {
      const { page, pageSize, search, status, applied_from, applied_to } =
        request.query;
      const term = search.trim();

      const where: Prisma.ApplicationWhereInput = {
        candidate: { deleted_at: null },
        ...(status ? { status } : {}),
        ...(applied_from || applied_to
          ? {
              applied_at: {
                ...(applied_from ? { gte: new Date(applied_from) } : {}),
                ...(applied_to ? { lte: new Date(applied_to) } : {}),
              },
            }
          : {}),
        ...(term
          ? {
              OR: [
                { job_title: { contains: term, mode: "insensitive" } },
                { company: { contains: term, mode: "insensitive" } },
                { source: { contains: term, mode: "insensitive" } },
                { notes: { contains: term, mode: "insensitive" } },
                {
                  candidate: {
                    deleted_at: null,
                    OR: [
                      { name: { contains: term, mode: "insensitive" } },
                      { email: { contains: term, mode: "insensitive" } },
                      { location: { contains: term, mode: "insensitive" } },
                    ],
                  },
                },
              ],
            }
          : {}),
      };

      const [total, rows] = await Promise.all([
        prisma.application.count({ where }),
        prisma.application.findMany({
          where,
          include: candidateInclude,
          orderBy: { applied_at: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
      ]);

      return {
        data: rows.map(serializeApplication),
        meta: buildPaginationMeta(page, pageSize, total),
      };
    },
  );

  r.get(
    "/applications/:id",
    {
      schema: {
        params: IdParamsSchema,
        response: {
          200: ApplicationSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const row = await prisma.application.findFirst({
        where: {
          id: request.params.id,
          candidate: { deleted_at: null },
        },
        include: candidateInclude,
      });
      if (!row) {
        throw new AppError(404, "Application not found");
      }
      return serializeApplication(row);
    },
  );

  r.get(
    "/candidates/:id/applications",
    {
      schema: {
        params: IdParamsSchema,
        response: {
          200: z.object({ data: z.array(ApplicationSchema) }),
          404: ErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const candidate = await prisma.candidate.findFirst({
        where: { id: request.params.id, deleted_at: null },
      });
      if (!candidate) {
        throw new AppError(404, "Candidate not found");
      }

      const rows = await prisma.application.findMany({
        where: { candidate_id: candidate.id },
        include: candidateInclude,
        orderBy: { applied_at: "desc" },
      });

      return { data: rows.map(serializeApplication) };
    },
  );

  r.post(
    "/applications",
    {
      schema: {
        body: ApplicationCreateSchema,
        response: {
          201: ApplicationSchema,
          400: ErrorResponseSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const candidate = await prisma.candidate.findFirst({
        where: { id: request.body.candidate_id, deleted_at: null },
      });
      if (!candidate) {
        throw new AppError(404, "Candidate not found");
      }

      const created = await prisma.application.create({
        data: {
          candidate_id: request.body.candidate_id,
          job_title: request.body.job_title,
          company: request.body.company,
          status: request.body.status ?? "applied",
          applied_at: new Date(request.body.applied_at),
          salary_expectation: request.body.salary_expectation ?? null,
          source: request.body.source ?? null,
          notes: request.body.notes ?? null,
          priority: request.body.priority ?? "medium",
        },
        include: candidateInclude,
      });

      return reply.status(201).send(serializeApplication(created));
    },
  );

  r.patch(
    "/applications/:id",
    {
      schema: {
        params: IdParamsSchema,
        body: ApplicationUpdateSchema,
        response: {
          200: ApplicationSchema,
          404: ErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const existing = await prisma.application.findFirst({
        where: {
          id: request.params.id,
          candidate: { deleted_at: null },
        },
      });
      if (!existing) {
        throw new AppError(404, "Application not found");
      }

      if (request.body.candidate_id) {
        const candidate = await prisma.candidate.findFirst({
          where: { id: request.body.candidate_id, deleted_at: null },
        });
        if (!candidate) {
          throw new AppError(404, "Candidate not found");
        }
      }

      const updated = await prisma.application.update({
        where: { id: existing.id },
        data: {
          ...(request.body.candidate_id !== undefined
            ? { candidate_id: request.body.candidate_id }
            : {}),
          ...(request.body.job_title !== undefined
            ? { job_title: request.body.job_title }
            : {}),
          ...(request.body.company !== undefined
            ? { company: request.body.company }
            : {}),
          ...(request.body.status !== undefined
            ? { status: request.body.status }
            : {}),
          ...(request.body.applied_at !== undefined
            ? { applied_at: new Date(request.body.applied_at) }
            : {}),
          ...(request.body.salary_expectation !== undefined
            ? { salary_expectation: request.body.salary_expectation }
            : {}),
          ...(request.body.source !== undefined
            ? { source: request.body.source ?? null }
            : {}),
          ...(request.body.notes !== undefined
            ? { notes: request.body.notes ?? null }
            : {}),
          ...(request.body.priority !== undefined
            ? { priority: request.body.priority }
            : {}),
        },
        include: candidateInclude,
      });

      return serializeApplication(updated);
    },
  );

  r.delete(
    "/applications/:id",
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
      const existing = await prisma.application.findFirst({
        where: {
          id: request.params.id,
          candidate: { deleted_at: null },
        },
      });
      if (!existing) {
        throw new AppError(404, "Application not found");
      }

      await prisma.application.delete({ where: { id: existing.id } });
      return { success: true as const };
    },
  );
};
