import { FastifyRequest, FastifyReply } from "fastify";
import { userService } from "@/services/userService";
import { auditService } from "@/services/auditService";
import { userSchema, uuidSchema } from "@/utils/validation";
import { ApiResponse, CreateUserRequest, UpdateUserRequest } from "@/types";

export class UserController {
  async getAllUsers(
    request: FastifyRequest<{
      Querystring: { search?: string; role?: string };
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const filters = request.query;
      const users = await userService.getAllUsers(filters);

      return reply.send({
        success: true,
        data: users,
      });
    } catch (error) {
      console.error("Get users error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getUserById(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { id } = request.params;
      const user = await userService.getUserById(id);

      if (!user) {
        return reply.status(404).send({
          success: false,
          error: "User not found",
        });
      }

      return reply.send({
        success: true,
        data: user,
      });
    } catch (error) {
      console.error("Get user error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async createUser(
    request: FastifyRequest<{ Body: CreateUserRequest }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const userData = request.body;

      // Check if user already exists
      const existingUser = await userService.getUserByEmail(userData.email);
      if (existingUser) {
        return reply.status(400).send({
          success: false,
          error: "User with this email already exists",
        });
      }

      const user = await userService.createUser(userData);

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Foydalanuvchi yaratildi",
        changes: { email: user.email, role: user.role },
      });

      return reply.status(201).send({
        success: true,
        data: user,
        message: "User created successfully",
      });
    } catch (error) {
      console.error("Create user error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async updateUser(
    request: FastifyRequest<{
      Params: { id: string };
      Body: UpdateUserRequest;
    }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { id } = request.params;
      const updateData = request.body;

      // Get current user for audit
      const currentUser = await userService.getUserById(id);
      if (!currentUser) {
        return reply.status(404).send({
          success: false,
          error: "User not found",
        });
      }

      // Check if email is already taken by another user
      if (updateData.email && updateData.email !== currentUser.email) {
        const existingUser = await userService.getUserByEmail(updateData.email);
        if (existingUser) {
          return reply.status(400).send({
            success: false,
            error: "Email is already taken",
          });
        }
      }

      const updatedUser = await userService.updateUser(id, updateData);

      // Log audit action with changes
      const changes: Record<string, any> = {};
      Object.keys(updateData).forEach((key) => {
        if (
          currentUser[key as keyof typeof currentUser] !==
          updateData[key as keyof typeof updateData]
        ) {
          changes[key] = `${currentUser[key as keyof typeof currentUser]} → ${
            updateData[key as keyof typeof updateData]
          }`;
        }
      });

      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Foydalanuvchi tahrirlandi",
        changes: { user_email: currentUser.email, ...changes },
      });

      return reply.send({
        success: true,
        data: updatedUser,
        message: "User updated successfully",
      });
    } catch (error) {
      console.error("Update user error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async deleteUser(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { id } = request.params;

      // Prevent self-deletion
      if (id === request.user!.id) {
        return reply.status(400).send({
          success: false,
          error: "Cannot delete your own account",
        });
      }

      // Get user for audit
      const user = await userService.getUserById(id);
      if (!user) {
        return reply.status(404).send({
          success: false,
          error: "User not found",
        });
      }

      const deleted = await userService.deleteUser(id);

      if (!deleted) {
        return reply.status(404).send({
          success: false,
          error: "User not found",
        });
      }

      // Log audit action
      await auditService.logAction({
        user_id: request.user!.id,
        user_name: request.user!.name,
        action: "Foydalanuvchi o'chirildi",
        changes: { user_email: user.email, user_role: user.role },
      });

      return reply.send({
        success: true,
        message: "User deleted successfully",
      });
    } catch (error) {
      console.error("Delete user error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getUserStats(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const stats = await userService.getUserStats();

      return reply.send({
        success: true,
        data: stats,
      });
    } catch (error) {
      console.error("Get user stats error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getRoles(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const roles = [
        {
          value: "Administrator",
          label: "Administrator",
          description: "To'liq ruxsat - barcha amallarni bajarish",
        },
        {
          value: "Operator",
          label: "Operator",
          description: "Integratsiyalarni qo'shish va tahrirlash",
        },
        {
          value: "Viewer",
          label: "Viewer",
          description: "Faqat ko'rish ruxsati",
        },
      ];

      return reply.send({
        success: true,
        data: roles,
      });
    } catch (error) {
      console.error("Get roles error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }
}

export const userController = new UserController();

