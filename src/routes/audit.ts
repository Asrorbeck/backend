import { FastifyInstance } from "fastify";
import { auditController } from "@/controllers/auditController";
import { authenticate, authorize } from "@/middleware/auth";
import { validateParams } from "@/middleware/validation";
import { auditLog } from "@/middleware/audit";
import { uuidSchema } from "@/utils/validation";

export async function auditRoutes(fastify: FastifyInstance) {
  // All audit routes require authentication
  fastify.get("/logs", {
    preHandler: [authenticate],
    handler: auditController.getAuditLogs.bind(auditController),
  });

  fastify.get("/recent", {
    preHandler: [authenticate],
    handler: auditController.getRecentActivity.bind(auditController),
  });

  fastify.get("/stats", {
    preHandler: [authenticate],
    handler: auditController.getAuditStats.bind(auditController),
  });

  fastify.get("/integrations/:integrationId/versions", {
    preHandler: [authenticate, validateParams(uuidSchema)],
    handler: auditController.getIntegrationVersions.bind(auditController),
  });

  fastify.post("/cleanup", {
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      auditLog("Eski audit yozuvlari tozalandi"),
    ],
    handler: auditController.cleanupOldLogs.bind(auditController),
  });
}

