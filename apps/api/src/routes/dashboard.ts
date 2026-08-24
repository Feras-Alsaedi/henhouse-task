import {
  APPLICATION_STATUSES,
  DashboardResponseSchema,
} from "@candidate-tracker/shared";
import type { FastifyPluginAsync } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { prisma } from "../lib/prisma.js";
import { serializeApplication } from "../lib/serialize.js";

export const dashboardRoutes: FastifyPluginAsync = async (app) => {
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.get(
    "/dashboard",
    {
      schema: {
        response: {
          200: DashboardResponseSchema,
        },
      },
    },
    async () => {
      const now = new Date();
      const monthStart = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
      );

      const eightWeeksAgo = new Date(now);
      eightWeeksAgo.setUTCDate(eightWeeksAgo.getUTCDate() - 7 * 8);

      const [
        total_candidates,
        total_applications,
        statusGroups,
        hired_this_month,
        rejectedCount,
        latestRows,
        recentForWeeks,
      ] = await Promise.all([
        prisma.candidate.count({ where: { deleted_at: null } }),
        prisma.application.count({
          where: { candidate: { deleted_at: null } },
        }),
        prisma.application.groupBy({
          by: ["status"],
          where: { candidate: { deleted_at: null } },
          _count: { _all: true },
        }),
        prisma.application.count({
          where: {
            status: "hired",
            updated_at: { gte: monthStart },
            candidate: { deleted_at: null },
          },
        }),
        prisma.application.count({
          where: {
            status: "rejected",
            candidate: { deleted_at: null },
          },
        }),
        prisma.application.findMany({
          where: { candidate: { deleted_at: null } },
          include: {
            candidate: {
              select: {
                id: true,
                name: true,
                email: true,
                location: true,
              },
            },
          },
          orderBy: { created_at: "desc" },
          take: 8,
        }),
        prisma.application.findMany({
          where: {
            created_at: { gte: eightWeeksAgo },
            candidate: { deleted_at: null },
          },
          select: { created_at: true },
        }),
      ]);

      const statusMap = new Map(
        statusGroups.map((g) => [g.status, g._count._all]),
      );

      const applications_by_status = APPLICATION_STATUSES.map((status) => ({
        status,
        count: statusMap.get(status) ?? 0,
      }));

      const rejection_rate =
        total_applications === 0
          ? 0
          : Number(((rejectedCount / total_applications) * 100).toFixed(1));

      const weekBuckets = new Map<string, number>();
      for (let i = 7; i >= 0; i -= 1) {
        const d = new Date(now);
        d.setUTCDate(d.getUTCDate() - i * 7);
        const weekStart = startOfIsoWeek(d);
        weekBuckets.set(weekStart.toISOString().slice(0, 10), 0);
      }

      for (const row of recentForWeeks) {
        const weekStart = startOfIsoWeek(row.created_at)
          .toISOString()
          .slice(0, 10);
        if (weekBuckets.has(weekStart)) {
          weekBuckets.set(weekStart, (weekBuckets.get(weekStart) ?? 0) + 1);
        }
      }

      const applications_per_week = [...weekBuckets.entries()].map(
        ([week_start, count]) => ({ week_start, count }),
      );

      return {
        total_candidates,
        total_applications,
        applications_by_status,
        hired_this_month,
        rejection_rate,
        latest_applications: latestRows.map(serializeApplication),
        applications_per_week,
      };
    },
  );
};

function startOfIsoWeek(date: Date): Date {
  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  const day = d.getUTCDay() || 7;
  if (day !== 1) {
    d.setUTCDate(d.getUTCDate() - (day - 1));
  }
  return d;
}
