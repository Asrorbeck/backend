import { FastifyRequest, FastifyReply } from "fastify";
import { verifyToken } from "@/utils/auth";
import { User } from "@/types";

declare module "fastify" {
  interface FastifyRequest {
    user?: User;
  }
}

export const authenticate = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  try {
    const token = request.headers.authorization?.replace("Bearer ", "");

    if (!token) {
      return reply.status(401).send({
        success: false,
        error: "Access token is required",
      });
    }

    const decoded = verifyToken(token);
    request.user = decoded;
  } catch (error) {
    return reply.status(401).send({
      success: false,
      error: "Invalid or expired token",
    });
  }
};

export const authorize = (allowedRoles: string[]) => {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({
        success: false,
        error: "Authentication required",
      });
    }

    if (!allowedRoles.includes(request.user.role)) {
      return reply.status(403).send({
        success: false,
        error: "Insufficient permissions",
      });
    }
  };
};

export const optionalAuth = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  try {
    const token = request.headers.authorization?.replace("Bearer ", "");

    if (token) {
      const decoded = verifyToken(token);
      request.user = decoded;
    }
  } catch (error) {
    // Optional auth - ignore errors
  }
};

