import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { config } from "@/config";
import { db, closePool } from "@/config/database";
import { ensureBucketExists } from "@/config/minio";
import { settingsService } from "@/services/settingsService";

// Import routes
import { authRoutes } from "@/routes/auth";
import { integrationRoutes } from "@/routes/integrations";
import { userRoutes } from "@/routes/users";
import { auditRoutes } from "@/routes/audit";
import { settingsRoutes } from "@/routes/settings";

const fastify = Fastify({
  logger: {
    level: config.server.nodeEnv === "development" ? "info" : "warn",
  },
});

// Register plugins
async function registerPlugins() {
  // CORS
  await fastify.register(cors, {
    origin: config.cors.origin,
    credentials: true,
  });

  // JWT
  await fastify.register(jwt, {
    secret: config.jwt.secret,
  });

  // Multipart for file uploads
  await fastify.register(multipart, {
    limits: {
      fileSize: config.upload.maxFileSize,
    },
  });

  // Swagger documentation
  await fastify.register(swagger, {
    openapi: {
      openapi: "3.0.0",
      info: {
        title: "Markaziy Bank Integratsiyalar Reestri API",
        description: "Backend API for Central Bank Integrations Registry",
        version: "1.0.0",
        contact: {
          name: "Markaziy Bank",
          email: "admin@cbu.uz",
        },
      },
      servers: [
        {
          url: `http://localhost:${config.server.port}`,
          description: "Development server",
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
      security: [
        {
          bearerAuth: [],
        },
      ],
    },
  });

  await fastify.register(swaggerUi, {
    routePrefix: "/docs",
    uiConfig: {
      docExpansion: "list",
      deepLinking: false,
    },
    uiHooks: {
      onRequest: function (request, reply, next) {
        next();
      },
      preHandler: function (request, reply, next) {
        next();
      },
    },
    staticCSP: true,
    transformStaticCSP: (header) => header,
    transformSpecification: (swaggerObject, request, reply) => {
      return swaggerObject;
    },
    transformSpecificationClone: true,
  });
}

// Register routes
async function registerRoutes() {
  await fastify.register(authRoutes, { prefix: "/api/auth" });
  await fastify.register(integrationRoutes, { prefix: "/api/integrations" });
  await fastify.register(userRoutes, { prefix: "/api/users" });
  await fastify.register(auditRoutes, { prefix: "/api/audit" });
  await fastify.register(settingsRoutes, { prefix: "/api/settings" });
}

// Health check endpoint
fastify.get("/health", async (request, reply) => {
  try {
    // Check database connection
    await db.query("SELECT 1");

    return {
      status: "healthy",
      timestamp: new Date().toISOString(),
      services: {
        database: "connected",
        minio: "connected",
      },
    };
  } catch (error) {
    reply.status(503);
    return {
      status: "unhealthy",
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
});

// Root endpoint
fastify.get("/", async (request, reply) => {
  return {
    message: "Markaziy Bank Integratsiyalar Reestri API",
    version: "1.0.0",
    documentation: "/docs",
    health: "/health",
  };
});

// Error handler
fastify.setErrorHandler((error, request, reply) => {
  fastify.log.error(error);

  if (error.validation) {
    reply.status(400).send({
      success: false,
      error: "Validation error",
      details: error.validation,
    });
    return;
  }

  reply.status(500).send({
    success: false,
    error: "Internal server error",
  });
});

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  fastify.log.info(`Received ${signal}, shutting down gracefully...`);

  try {
    await fastify.close();
    await closePool();
    fastify.log.info("Server closed successfully");
    process.exit(0);
  } catch (error) {
    fastify.log.error("Error during shutdown:", error);
    process.exit(1);
  }
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Start server
const start = async () => {
  try {
    // Register plugins
    await registerPlugins();

    // Register routes
    await registerRoutes();

    // Initialize MinIO bucket
    await ensureBucketExists(config.minio.bucketName);

    // Initialize default settings
    await settingsService.initializeDefaultSettings();

    // Start server
    await fastify.listen({
      port: config.server.port,
      host: config.server.host,
    });

    fastify.log.info(
      `Server is running on http://${config.server.host}:${config.server.port}`
    );
    fastify.log.info(
      `API documentation available at http://${config.server.host}:${config.server.port}/docs`
    );
  } catch (error) {
    fastify.log.error("Error starting server:", error);
    console.error("Detailed error:", error);
    process.exit(1);
  }
};

start();
