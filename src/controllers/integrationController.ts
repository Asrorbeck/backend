import { FastifyRequest, FastifyReply } from "fastify";
import { integrationService } from "@/services/integrationService";
import { fileService } from "@/services/fileService";
import { auditService } from "@/services/auditService";
import { exportIntegrationsToExcel } from "@/utils/excel";
import {
  integrationFiltersSchema,
  integrationSchema,
  uuidSchema,
} from "@/utils/validation";
import {
  ApiResponse,
  IntegrationFilters,
  CreateIntegrationRequest,
  UpdateIntegrationRequest,
} from "@/types";

export class IntegrationController {
  async getAllIntegrations(
    request: FastifyRequest<{ Querystring: IntegrationFilters }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const filters = request.query;
      const { integrations, total } =
        await integrationService.getAllIntegrations(filters);

      const page = filters.page || 1;
      const limit = filters.limit || 10;
      const totalPages = Math.ceil(total / limit);

      return reply.send({
        success: true,
        data: {
          integrations,
          pagination: {
            page,
            limit,
            total,
            total_pages: totalPages,
          },
        },
      });
    } catch (error) {
      console.error("Get integrations error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getIntegrationById(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { id } = request.params;
      const integration = await integrationService.getIntegrationById(id);

      if (!integration) {
        return reply.status(404).send({
          success: false,
          error: "Integration not found",
        });
      }

      // Get files for this integration
      const files = await fileService.getFilesByIntegrationId(id);

      return reply.send({
        success: true,
        data: {
          ...integration,
          files,
        },
      });
    } catch (error) {
      console.error("Get integration error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async createIntegration(
    request: FastifyRequest<{ Body: CreateIntegrationRequest }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const integrationData = request.body;
      const integration = await integrationService.createIntegration(
        integrationData,
        request.user!.id
      );

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Integratsiya yaratildi",
        integration_id: integration.id,
        integration_name: integration.nomi,
      });

      return reply.status(201).send({
        success: true,
        data: integration,
        message: "Integration created successfully",
      });
    } catch (error) {
      console.error("Create integration error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async updateIntegration(
    request: FastifyRequest<{
      Params: { id: string };
      Body: UpdateIntegrationRequest;
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { id } = request.params;
      const updateData = request.body;

      // Get current integration for audit
      const currentIntegration = await integrationService.getIntegrationById(
        id
      );
      if (!currentIntegration) {
        return reply.status(404).send({
          success: false,
          error: "Integration not found",
        });
      }

      const updatedIntegration = await integrationService.updateIntegration(
        id,
        updateData
      );

      // Log audit action with changes
      const changes: Record<string, any> = {};
      Object.keys(updateData).forEach((key) => {
        if (
          currentIntegration[key as keyof typeof currentIntegration] !==
          updateData[key as keyof typeof updateData]
        ) {
          changes[key] = `${
            currentIntegration[key as keyof typeof currentIntegration]
          } → ${updateData[key as keyof typeof updateData]}`;
        }
      });

      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Integratsiya tahrirlandi",
        integration_id: id,
        integration_name: updatedIntegration?.nomi,
        changes,
      });

      return reply.send({
        success: true,
        data: updatedIntegration,
        message: "Integration updated successfully",
      });
    } catch (error) {
      console.error("Update integration error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async deleteIntegration(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { id } = request.params;

      // Get integration for audit
      const integration = await integrationService.getIntegrationById(id);
      if (!integration) {
        return reply.status(404).send({
          success: false,
          error: "Integration not found",
        });
      }

      const deleted = await integrationService.deleteIntegration(id);

      if (!deleted) {
        return reply.status(404).send({
          success: false,
          error: "Integration not found",
        });
      }

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Integratsiya o'chirildi",
        integration_id: id,
        integration_name: integration.nomi,
      });

      return reply.send({
        success: true,
        message: "Integration deleted successfully",
      });
    } catch (error) {
      console.error("Delete integration error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async exportIntegrations(
    request: FastifyRequest<{ Querystring: IntegrationFilters }>,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const filters = request.query;
      const { integrations } = await integrationService.getAllIntegrations({
        ...filters,
        limit: 10000,
      });

      const excelBuffer = exportIntegrationsToExcel(
        integrations,
        "integratsiyalar",
        filters.visibleColumns ? filters.visibleColumns.split(",") : []
      );

      const filename = `integratsiyalar_${
        new Date().toISOString().split("T")[0]
      }.xlsx`;

      reply.header(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      reply.header("Content-Disposition", `attachment; filename="${filename}"`);
      reply.send(excelBuffer);
    } catch (error) {
      console.error("Export integrations error:", error);
      reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async uploadFile(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const data = await request.file();

      if (!data) {
        return reply.status(400).send({
          success: false,
          error: "No file uploaded",
        });
      }

      const { integration_id } = data.fields as { integration_id: string };

      if (!integration_id) {
        return reply.status(400).send({
          success: false,
          error: "Integration ID is required",
        });
      }

      // Check if integration exists
      const integration = await integrationService.getIntegrationById(
        integration_id
      );
      if (!integration) {
        return reply.status(404).send({
          success: false,
          error: "Integration not found",
        });
      }

      const buffer = await data.toBuffer();
      const file = await fileService.uploadFile(
        integration_id,
        buffer,
        data.filename,
        data.mimetype,
        request.user!.id
      );

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Fayl yuklandi",
        integration_id,
        integration_name: integration.nomi,
        changes: { filename: data.filename },
      });

      return reply.send({
        success: true,
        data: file,
        message: "File uploaded successfully",
      });
    } catch (error) {
      console.error("Upload file error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getFiles(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { id } = request.params;
      const files = await fileService.getFilesByIntegrationId(id);

      return reply.send({
        success: true,
        data: files,
      });
    } catch (error) {
      console.error("Get files error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async downloadFile(
    request: FastifyRequest<{ Params: { fileId: string } }>,
    reply: FastifyReply
  ): Promise<void> {
    try {
      const { fileId } = request.params;
      const file = await fileService.getFileById(fileId);

      if (!file) {
        reply.status(404).send({
          success: false,
          error: "File not found",
        });
        return;
      }

      const stream = await fileService.getFileStream(fileId);
      if (!stream) {
        reply.status(404).send({
          success: false,
          error: "File not found in storage",
        });
        return;
      }

      reply.header("Content-Type", file.mime_type);
      reply.header(
        "Content-Disposition",
        `attachment; filename="${file.original_name}"`
      );
      reply.send(stream);
    } catch (error) {
      console.error("Download file error:", error);
      reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async deleteFile(
    request: FastifyRequest<{ Params: { fileId: string } }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { fileId } = request.params;
      const file = await fileService.getFileById(fileId);

      if (!file) {
        return reply.status(404).send({
          success: false,
          error: "File not found",
        });
      }

      const deleted = await fileService.deleteFile(fileId);

      if (!deleted) {
        return reply.status(500).send({
          success: false,
          error: "Failed to delete file",
        });
      }

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Fayl o'chirildi",
        integration_id: file.integration_id,
        changes: { filename: file.original_name },
      });

      return reply.send({
        success: true,
        message: "File deleted successfully",
      });
    } catch (error) {
      console.error("Delete file error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getStats(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const stats = await integrationService.getIntegrationStats();
      const recentActivity = await auditService.getRecentActivity(10);

      return reply.send({
        success: true,
        data: {
          ...stats,
          recent_activity: recentActivity,
        },
      });
    } catch (error) {
      console.error("Get stats error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }
}

export const integrationController = new IntegrationController();
