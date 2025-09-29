import { FastifyRequest, FastifyReply } from "fastify";
import { auditService } from "@/services/auditService";
import { ApiResponse } from "@/types";

export class AuditController {
  async getAuditLogs(
    request: FastifyRequest<{
      Querystring: {
        page?: number;
        limit?: number;
        user_id?: string;
        integration_id?: string;
        action?: string;
        date_from?: string;
        date_to?: string;
      };
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const filters = request.query;
      const { logs, total } = await auditService.getAuditLogs(filters);

      const page = filters.page || 1;
      const limit = filters.limit || 50;
      const totalPages = Math.ceil(total / limit);

      return reply.send({
        success: true,
        data: logs,
        pagination: {
          page,
          limit,
          total,
          total_pages: totalPages,
        },
      });
    } catch (error) {
      console.error("Get audit logs error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getRecentActivity(
    request: FastifyRequest<{
      Querystring: { limit?: number };
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { limit = 10 } = request.query;
      const logs = await auditService.getRecentActivity(limit);

      return reply.send({
        success: true,
        data: logs,
      });
    } catch (error) {
      console.error("Get recent activity error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getIntegrationVersions(
    request: FastifyRequest<{
      Params: { integrationId: string };
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { integrationId } = request.params;
      const versions = await auditService.getIntegrationVersions(integrationId);

      return reply.send({
        success: true,
        data: versions,
      });
    } catch (error) {
      console.error("Get integration versions error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getAuditStats(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const stats = await auditService.getAuditStats();

      return reply.send({
        success: true,
        data: stats,
      });
    } catch (error) {
      console.error("Get audit stats error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async cleanupOldLogs(
    request: FastifyRequest<{
      Body: { daysToKeep?: number };
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { daysToKeep = 90 } = request.body;
      const deletedCount = await auditService.cleanupOldLogs(daysToKeep);

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Eski audit yozuvlari tozalandi",
        changes: { deleted_count: deletedCount, days_kept: daysToKeep },
      });

      return reply.send({
        success: true,
        data: { deleted_count: deletedCount },
        message: `Cleaned up ${deletedCount} old audit logs`,
      });
    } catch (error) {
      console.error("Cleanup old logs error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }
}

export const auditController = new AuditController();

