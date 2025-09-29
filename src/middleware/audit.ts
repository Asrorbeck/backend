import { FastifyRequest, FastifyReply } from "fastify";
import { auditService } from "@/services/auditService";

export const auditLog = (action: string) => {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const originalSend = reply.send;

    reply.send = function (payload: any) {
      // Log audit after response is sent
      setImmediate(async () => {
        try {
          if (request.user && reply.statusCode < 400) {
            await auditService.logAction({
              user_id: request.user.id,
              user_name: request.user.name,
              action,
              integration_id: request.params?.id,
              integration_name: payload?.data?.nomi,
              changes: request.method !== "GET" ? request.body : undefined,
            });
          }
        } catch (error) {
          console.error("Audit logging error:", error);
        }
      });

      return originalSend.call(this, payload);
    };
  };
};

