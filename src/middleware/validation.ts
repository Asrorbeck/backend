import { FastifyRequest, FastifyReply } from "fastify";
import { validateSchema } from "@/utils/validation";
import { ZodSchema } from "zod";

export const validateBody = (schema: ZodSchema) => {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const validatedData = validateSchema(schema, request.body);
      request.body = validatedData;
    } catch (error) {
      return reply.status(400).send({
        success: false,
        error: error instanceof Error ? error.message : "Validation error",
      });
    }
  };
};

export const validateQuery = (schema: ZodSchema) => {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const validatedData = validateSchema(schema, request.query);
      request.query = validatedData;
    } catch (error) {
      return reply.status(400).send({
        success: false,
        error:
          error instanceof Error ? error.message : "Query validation error",
      });
    }
  };
};

export const validateParams = (schema: ZodSchema) => {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const validatedData = validateSchema(schema, request.params);
      request.params = validatedData;
    } catch (error) {
      return reply.status(400).send({
        success: false,
        error:
          error instanceof Error ? error.message : "Parameter validation error",
      });
    }
  };
};

