import { FastifyInstance } from "fastify";
import { integrationController } from "@/controllers/integrationController";
import { authenticate, authorize, optionalAuth } from "@/middleware/auth";
import {
  validateQuery,
  validateParams,
  validateBody,
} from "@/middleware/validation";
import { auditLog } from "@/middleware/audit";
import {
  integrationFiltersSchema,
  integrationSchema,
  uuidSchema,
} from "@/utils/validation";

export async function integrationRoutes(fastify: FastifyInstance) {
  // Public routes (with optional auth for analytics)
  fastify.get("/stats", {
    schema: {
      description: "Get integration statistics",
      tags: ["Integrations"],
      response: {
        200: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                total: { type: "number" },
                active: { type: "number" },
                test: { type: "number" },
                archived: { type: "number" },
                by_technology: {
                  type: "object",
                  properties: {
                    REST: { type: "number" },
                    SOAP: { type: "number" },
                    MQ: { type: "number" },
                    "File exchange": { type: "number" },
                  },
                },
                by_ministry: {
                  type: "object",
                },
              },
            },
          },
        },
      },
    },
    preHandler: [optionalAuth],
    handler: integrationController.getStats.bind(integrationController),
  });

  // Protected routes
  fastify.get("/", {
    schema: {
      description: "Get all integrations with filters and pagination",
      tags: ["Integrations"],
      security: [{ bearerAuth: [] }],
      querystring: {
        type: "object",
        properties: {
          page: {
            type: "string",
            default: "1",
            description: "Page number (default: 1)",
          },
          limit: {
            type: "string",
            default: "10",
            description: "Items per page (default: 10)",
          },
          search: {
            type: "string",
            description: "Search term",
          },
          vazirlik: {
            type: "string",
            description: "Ministry filter",
          },
          texnologiya: {
            type: "string",
            enum: ["REST", "SOAP", "MQ", "File exchange"],
            description: "Technology filter",
          },
          status: {
            type: "string",
            enum: ["Active", "Test", "Archived"],
            description: "Status filter",
          },
          sort_by: {
            type: "string",
            description: "Sort field",
          },
          sort_order: {
            type: "string",
            enum: ["asc", "desc"],
            description: "Sort order",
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
                integrations: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      nomi: { type: "string" },
                      vazirlik: { type: "string" },
                      texnologiya: { type: "string" },
                      status: { type: "string" },
                      sana: { type: "string" },
                      muddat: { type: "string" },
                    },
                  },
                },
                pagination: {
                  type: "object",
                  properties: {
                    page: { type: "number" },
                    limit: { type: "number" },
                    total: { type: "number" },
                    pages: { type: "number" },
                  },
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
    preHandler: [authenticate, validateQuery(integrationFiltersSchema)],
    handler: integrationController.getAllIntegrations.bind(
      integrationController
    ) as any,
  });

  fastify.get("/export", {
    preHandler: [authenticate, validateQuery(integrationFiltersSchema)],
    handler: integrationController.exportIntegrations.bind(
      integrationController
    ),
  });

  fastify.get("/:id", {
    schema: {
      description: "Get integration by ID",
      tags: ["Integrations"],
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Integration ID",
          },
        },
        required: ["id"],
      },
      response: {
        200: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                id: { type: "string" },
                nomi: { type: "string" },
                vazirlik: { type: "string" },
                huquqiy_asos: { type: "string" },
                texnologiya: { type: "string" },
                status: { type: "string" },
                sana: { type: "string" },
                muddat: { type: "string" },
                tavsif: { type: "string" },
                tashkilot_turi: { type: "string" },
                sorovlar_ortacha_oylik: { type: "number" },
                qaysi_tashkilot_tomondan: { type: "string" },
                axborot_tizimi_nomi: { type: "string" },
                tashkilot_shakli: { type: "string" },
                asosiy_maqsad: { type: "string" },
                normativ_huquqiy_hujjat: { type: "string" },
                texnologik_yoriknoma_mavjudligi: { type: "boolean" },
                maqlumot_almashish_sharti: { type: "string" },
                mspd_manzil: { type: "string" },
                created_by: { type: "string" },
                created_at: { type: "string" },
                updated_at: { type: "string" },
                files: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      filename: { type: "string" },
                      original_name: { type: "string" },
                      file_size: { type: "number" },
                      mime_type: { type: "string" },
                      created_at: { type: "string" },
                    },
                  },
                },
              },
            },
          },
        },
        404: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            error: { type: "string" },
          },
        },
      },
    },
    preHandler: [authenticate, validateParams(uuidSchema)],
    handler: integrationController.getIntegrationById.bind(
      integrationController
    ) as any,
  });

  fastify.post("/", {
    schema: {
      description: "Create a new integration",
      tags: ["Integrations"],
      security: [{ bearerAuth: [] }],
      body: {
        type: "object",
        required: [
          "nomi",
          "vazirlik",
          "huquqiy_asos",
          "texnologiya",
          "status",
          "sana",
          "muddat",
        ],
        properties: {
          nomi: {
            type: "string",
            minLength: 1,
            maxLength: 500,
            description: "Integration name",
          },
          vazirlik: {
            type: "string",
            minLength: 1,
            maxLength: 255,
            description: "Ministry/Organization name",
          },
          huquqiy_asos: {
            type: "string",
            minLength: 1,
            description: "Legal basis",
          },
          texnologiya: {
            type: "string",
            enum: ["REST", "SOAP", "MQ", "File exchange"],
            description: "Technology type",
          },
          status: {
            type: "string",
            enum: ["Active", "Test", "Archived"],
            description: "Integration status",
          },
          sana: {
            type: "string",
            pattern: "^\\d{4}-\\d{2}-\\d{2}$",
            description: "Start date in YYYY-MM-DD format",
          },
          muddat: {
            type: "string",
            pattern: "^\\d{4}-\\d{2}-\\d{2}$",
            description: "End date in YYYY-MM-DD format",
          },
          tavsif: {
            type: "string",
            description: "Description (optional)",
          },
          tashkilot_turi: {
            type: "string",
            description: "Organization type (optional)",
          },
          sorovlar_ortacha_oylik: {
            type: "integer",
            minimum: 1,
            description: "Average monthly requests (optional)",
          },
          qaysi_tashkilot_tomondan: {
            type: "string",
            description: "Which organization (optional)",
          },
          axborot_tizimi_nomi: {
            type: "string",
            description: "Information system name (optional)",
          },
          tashkilot_shakli: {
            type: "string",
            description: "Organization form (optional)",
          },
          asosiy_maqsad: {
            type: "string",
            description: "Main purpose (optional)",
          },
          normativ_huquqiy_hujjat: {
            type: "string",
            description: "Regulatory legal document (optional)",
          },
          texnologik_yoriknoma_mavjudligi: {
            type: "boolean",
            description: "Technical specification availability (optional)",
          },
          maqlumot_almashish_sharti: {
            type: "string",
            description: "Data exchange conditions (optional)",
          },
          mspd_manzil: {
            type: "string",
            description: "MSPD address (optional)",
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
                nomi: { type: "string" },
                vazirlik: { type: "string" },
                texnologiya: { type: "string" },
                status: { type: "string" },
                sana: { type: "string" },
                muddat: { type: "string" },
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
      authorize(["Administrator", "Operator"]),
      validateBody(integrationSchema),
      auditLog("Integratsiya yaratildi"),
    ],
    handler: integrationController.createIntegration.bind(
      integrationController
    ) as any,
  });

  fastify.put("/:id", {
    schema: {
      description: "Update an existing integration",
      tags: ["Integrations"],
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Integration ID",
          },
        },
        required: ["id"],
      },
      body: {
        type: "object",
        properties: {
          nomi: {
            type: "string",
            minLength: 1,
            maxLength: 500,
            description: "Integration name",
          },
          vazirlik: {
            type: "string",
            minLength: 1,
            maxLength: 255,
            description: "Ministry/Organization name",
          },
          huquqiy_asos: {
            type: "string",
            minLength: 1,
            description: "Legal basis",
          },
          texnologiya: {
            type: "string",
            enum: ["REST", "SOAP", "MQ", "File exchange"],
            description: "Technology type",
          },
          status: {
            type: "string",
            enum: ["Active", "Test", "Archived"],
            description: "Integration status",
          },
          sana: {
            type: "string",
            pattern: "^\\d{4}-\\d{2}-\\d{2}$",
            description: "Start date in YYYY-MM-DD format",
          },
          muddat: {
            type: "string",
            pattern: "^\\d{4}-\\d{2}-\\d{2}$",
            description: "End date in YYYY-MM-DD format",
          },
          tavsif: {
            type: "string",
            description: "Description (optional)",
          },
          tashkilot_turi: {
            type: "string",
            description: "Organization type (optional)",
          },
          sorovlar_ortacha_oylik: {
            type: "integer",
            minimum: 1,
            description: "Average monthly requests (optional)",
          },
          qaysi_tashkilot_tomondan: {
            type: "string",
            description: "Which organization (optional)",
          },
          axborot_tizimi_nomi: {
            type: "string",
            description: "Information system name (optional)",
          },
          tashkilot_shakli: {
            type: "string",
            description: "Organization form (optional)",
          },
          asosiy_maqsad: {
            type: "string",
            description: "Main purpose (optional)",
          },
          normativ_huquqiy_hujjat: {
            type: "string",
            description: "Regulatory legal document (optional)",
          },
          texnologik_yoriknoma_mavjudligi: {
            type: "boolean",
            description: "Technical specification availability (optional)",
          },
          maqlumot_almashish_sharti: {
            type: "string",
            description: "Data exchange conditions (optional)",
          },
          mspd_manzil: {
            type: "string",
            description: "MSPD address (optional)",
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
                id: { type: "string" },
                nomi: { type: "string" },
                vazirlik: { type: "string" },
                texnologiya: { type: "string" },
                status: { type: "string" },
                sana: { type: "string" },
                muddat: { type: "string" },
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
        404: {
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
      authorize(["Administrator", "Operator"]),
      validateParams(uuidSchema),
      validateBody(integrationSchema.partial()),
      auditLog("Integratsiya tahrirlandi"),
    ],
    handler: integrationController.updateIntegration.bind(
      integrationController
    ) as any,
  });

  fastify.delete("/:id", {
    preHandler: [
      authenticate,
      authorize(["Administrator"]),
      validateParams(uuidSchema),
      auditLog("Integratsiya o'chirildi"),
    ],
    handler: integrationController.deleteIntegration.bind(
      integrationController
    ),
  });

  // File routes
  fastify.post("/:id/files", {
    schema: {
      description: "Upload a file for an integration",
      tags: ["Integrations"],
      security: [{ bearerAuth: [] }],
      params: {
        type: "object",
        properties: {
          id: {
            type: "string",
            format: "uuid",
            description: "Integration ID",
          },
        },
        required: ["id"],
      },
      consumes: ["multipart/form-data"],
      body: {
        type: "object",
        properties: {
          file: {
            type: "string",
            format: "binary",
            description: "File to upload",
          },
        },
        required: ["file"],
      },
      response: {
        200: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              properties: {
                id: { type: "string" },
                filename: { type: "string" },
                size: { type: "number" },
                mimetype: { type: "string" },
                uploaded_at: { type: "string" },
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
        404: {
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
      authorize(["Administrator", "Operator"]),
      validateParams(uuidSchema),
    ],
    handler: integrationController.uploadFile.bind(integrationController),
  });

  fastify.get("/:id/files", {
    preHandler: [authenticate, validateParams(uuidSchema)],
    handler: integrationController.getFiles.bind(integrationController),
  });

  fastify.get("/files/:fileId/download", {
    preHandler: [authenticate, validateParams(uuidSchema)],
    handler: integrationController.downloadFile.bind(integrationController),
  });

  fastify.delete("/files/:fileId", {
    preHandler: [
      authenticate,
      authorize(["Administrator", "Operator"]),
      validateParams(uuidSchema),
    ],
    handler: integrationController.deleteFile.bind(integrationController),
  });
}
