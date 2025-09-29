import { FastifyInstance } from "fastify";
import { userController } from "@/controllers/userController";
import { authenticate, authorize } from "@/middleware/auth";
import { validateBody, validateParams } from "@/middleware/validation";
import { auditLog } from "@/middleware/audit";
import { userSchema, uuidSchema } from "@/utils/validation";

export async function userRoutes(fastify: FastifyInstance) {
  // All user routes require authentication and admin role
  fastify.get("/", {
    preHandler: [authenticate, authorize(["Administrator"])],
    handler: userController.getAllUsers.bind(userController),
  });

  fastify.get("/stats", {
    preHandler: [authenticate, authorize(["Administrator"])],
    handler: userController.getUserStats.bind(userController),
  });

  fastify.get("/roles", {
    preHandler: [authenticate, authorize(["Administrator"])],
    handler: userController.getRoles.bind(userController),
  });

  fastify.get("/:id", {
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      validateParams(uuidSchema),
    ],
    handler: userController.getUserById.bind(userController),
  });

  fastify.post("/", {
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      validateBody(userSchema),
      auditLog("Foydalanuvchi yaratildi"),
    ],
    handler: userController.createUser.bind(userController),
  });

  fastify.put("/:id", {
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      validateParams(uuidSchema),
      validateBody(userSchema.partial()),
      auditLog("Foydalanuvchi tahrirlandi"),
    ],
    handler: userController.updateUser.bind(userController),
  });

  fastify.delete("/:id", {
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      validateParams(uuidSchema),
      auditLog("Foydalanuvchi o'chirildi"),
    ],
    handler: userController.deleteUser.bind(userController),
  });
}

