import cors from "@fastify/cors";
import Fastify from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { registerErrorHandler } from "./plugins/error-handler.js";
import { applicationsRoutes } from "./routes/applications.js";
import { candidatesRoutes } from "./routes/candidates.js";
import { dashboardRoutes } from "./routes/dashboard.js";

export async function buildApp() {
  const app = Fastify({
    logger: true,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cors, {
    origin: true,
  });

  registerErrorHandler(app);

  app.get("/health", async () => ({ ok: true }));

  await app.register(
    async (api) => {
      await api.register(candidatesRoutes);
      await api.register(applicationsRoutes);
      await api.register(dashboardRoutes);
    },
    { prefix: "/api" },
  );

  return app;
}
