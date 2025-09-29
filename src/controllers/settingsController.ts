import { FastifyRequest, FastifyReply } from "fastify";
import { settingsService } from "@/services/settingsService";
import { auditService } from "@/services/auditService";
import { settingsSchema } from "@/utils/validation";
import { ApiResponse, UpdateSettingsRequest } from "@/types";

export class SettingsController {
  async getAllSettings(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const settings = await settingsService.getAllSettings();

      return reply.send({
        success: true,
        data: settings,
      });
    } catch (error) {
      console.error("Get settings error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getSetting(
    request: FastifyRequest<{
      Params: { key: string };
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { key } = request.params;
      const value = await settingsService.getSetting(key);

      if (value === null) {
        return reply.status(404).send({
          success: false,
          error: "Setting not found",
        });
      }

      return reply.send({
        success: true,
        data: { key, value },
      });
    } catch (error) {
      console.error("Get setting error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async updateSettings(
    request: FastifyRequest<{
      Body: UpdateSettingsRequest;
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const settings = request.body;
      await settingsService.updateSettings(settings, request.user!.id);

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Sozlamalar o'zgartirildi",
        changes: settings,
      });

      return reply.send({
        success: true,
        message: "Settings updated successfully",
      });
    } catch (error) {
      console.error("Update settings error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async updateSetting(
    request: FastifyRequest<{
      Params: { key: string };
      Body: { value: any };
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { key } = request.params;
      const { value } = request.body;

      await settingsService.updateSetting(key, value, request.user!.id);

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Sozlama o'zgartirildi",
        changes: { [key]: value },
      });

      return reply.send({
        success: true,
        message: "Setting updated successfully",
      });
    } catch (error) {
      console.error("Update setting error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async deleteSetting(
    request: FastifyRequest<{
      Params: { key: string };
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { key } = request.params;
      const deleted = await settingsService.deleteSetting(key);

      if (!deleted) {
        return reply.status(404).send({
          success: false,
          error: "Setting not found",
        });
      }

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Sozlama o'chirildi",
        changes: { key },
      });

      return reply.send({
        success: true,
        message: "Setting deleted successfully",
      });
    } catch (error) {
      console.error("Delete setting error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async resetToDefaults(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      await settingsService.initializeDefaultSettings();

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Sozlamalar standart qiymatlarga qaytarildi",
      });

      return reply.send({
        success: true,
        message: "Settings reset to defaults successfully",
      });
    } catch (error) {
      console.error("Reset settings error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async exportSettings(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const settings = await settingsService.getAllSettings();
      const exportData = {
        exported_at: new Date().toISOString(),
        exported_by: request.user!.name,
        settings,
      };

      return reply.send({
        success: true,
        data: exportData,
        message: "Settings exported successfully",
      });
    } catch (error) {
      console.error("Export settings error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }
}

export const settingsController = new SettingsController();

