import { FastifyInstance } from "fastify";
import { settingsController } from "@/controllers/settingsController";
import { authenticate, authorize } from "@/middleware/auth";
import { validateBody, validateParams } from "@/middleware/validation";
import { auditLog } from "@/middleware/audit";
import { settingsSchema } from "@/utils/validation";

export async function settingsRoutes(fastify: FastifyInstance) {
  // All settings routes require authentication and admin role
  fastify.get("/", {
    preHandler: [authenticate, authorize(["Administrator"])],
    handler: settingsController.getAllSettings.bind(settingsController),
  });

  fastify.get("/:key", {
    preHandler: [authenticate, authorize(["Administrator"])],
    handler: settingsController.getSetting.bind(settingsController),
  });

  fastify.put("/", {
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      validateBody(settingsSchema),
      auditLog("Sozlamalar o'zgartirildi"),
    ],
    handler: settingsController.updateSettings.bind(settingsController),
  });

  fastify.put("/:key", {
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      auditLog("Sozlama o'zgartirildi"),
    ],
    handler: settingsController.updateSetting.bind(settingsController),
  });

  fastify.delete("/:key", {
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      auditLog("Sozlama o'chirildi"),
    ],
    handler: settingsController.deleteSetting.bind(settingsController),
  });

  fastify.post("/reset", {
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      auditLog("Sozlamalar standart qiymatlarga qaytarildi"),
    ],
    handler: settingsController.resetToDefaults.bind(settingsController),
  });

  fastify.get("/export", {
    preHandler: [authenticate, authorize(["Administrator"])],
    handler: settingsController.exportSettings.bind(settingsController),
  });
}

