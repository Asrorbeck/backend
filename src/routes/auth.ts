import { FastifyInstance } from "fastify";
import { authController } from "@/controllers/authController";
import { authenticate, authorize } from "@/middleware/auth";
import { validateBody } from "@/middleware/validation";
import { loginSchema, userSchema } from "@/utils/validation";

export async function authRoutes(fastify: FastifyInstance) {
  // Public routes
  fastify.post("/login", {
    schema: {
      description: "User login",
      tags: ["Authentication"],
      body: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: {
            type: "string",
            format: "email",
            description: "User email address",
          },
          password: {
            type: "string",
            minLength: 1,
            description: "User password",
          },
        },
      },
      response: {
        200: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                user: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    name: { type: "string" },
                    email: { type: "string" },
                    role: { type: "string" },
                  },
                },
                token: {
                  type: "string",
                  description: "Access token (30 minutes)",
                },
                refresh_token: {
                  type: "string",
                  description: "Refresh token (30 days)",
                },
              },
            },
          },
        },
        400: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            error: { type: "string" },
          },
        },
      },
    },
    preHandler: [validateBody(loginSchema)],
    handler: authController.login.bind(authController),
  });

  fastify.post("/register", {
    schema: {
      description: "Register new user (Admin only)",
      tags: ["Authentication"],
      security: [{ bearerAuth: [] }],
      body: {
        type: "object",
        required: ["name", "email", "password", "role"],
        properties: {
          name: {
            type: "string",
            minLength: 2,
            maxLength: 255,
            description: "User full name",
          },
          email: {
            type: "string",
            format: "email",
            description: "User email address",
          },
          password: {
            type: "string",
            minLength: 6,
            description: "User password",
          },
          role: {
            type: "string",
            enum: ["Administrator", "Operator", "Viewer"],
            description: "User role",
          },
        },
      },
      response: {
        201: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                email: { type: "string" },
                role: { type: "string" },
                created_at: { type: "string" },
              },
            },
          },
        },
        400: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            error: { type: "string" },
          },
        },
      },
    },
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      validateBody(userSchema),
    ],
    handler: authController.register.bind(authController),
  });

  fastify.post("/refresh", {
    schema: {
      description: "Refresh access token using refresh token",
      tags: ["Authentication"],
      body: {
        type: "object",
        required: ["refresh_token"],
        properties: {
          refresh_token: {
            type: "string",
            description: "Valid refresh token",
          },
        },
      },
      response: {
        200: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                token: {
                  type: "string",
                  description: "New access token (30 minutes)",
                },
              },
            },
          },
        },
        400: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            error: { type: "string" },
          },
        },
        401: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            error: { type: "string" },
          },
        },
      },
    },
    handler: authController.refreshToken.bind(authController),
  });

  fastify.post("/logout", {
    preHandler: [authenticate],
    handler: authController.logout.bind(authController),
  });

  // Protected routes
  fastify.get("/profile", {
    preHandler: [authenticate],
    handler: authController.getProfile.bind(authController),
  });

  fastify.put("/profile", {
    preHandler: [authenticate],
    handler: authController.updateProfile.bind(authController),
  });
}
