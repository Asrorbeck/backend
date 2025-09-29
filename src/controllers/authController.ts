import { FastifyRequest, FastifyReply } from "fastify";
import { userService } from "@/services/userService";
import { generateTokens } from "@/utils/auth";
import { loginSchema, userSchema } from "@/utils/validation";
import {
  ApiResponse,
  LoginRequest,
  LoginResponse,
  CreateUserRequest,
} from "@/types";

export class AuthController {
  async login(
    request: FastifyRequest<{ Body: LoginRequest }>,
    reply: FastifyReply
  ): Promise<ApiResponse<LoginResponse>> {
    try {
      const { email, password } = request.body;

      const user = await userService.verifyPassword(email, password);
      if (!user) {
        return reply.status(401).send({
          success: false,
          error: "Invalid email or password",
        });
      }

      if (!user.is_active) {
        return reply.status(401).send({
          success: false,
          error: "Account is deactivated",
        });
      }

      const { token, refreshToken } = generateTokens(user);
      await userService.updateLastLogin(user.id);

      return reply.send({
        success: true,
        data: {
          user,
          token,
          refresh_token: refreshToken,
        },
      });
    } catch (error) {
      console.error("Login error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async register(
    request: FastifyRequest<{ Body: CreateUserRequest }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      // Check if user already exists
      const existingUser = await userService.getUserByEmail(request.body.email);
      if (existingUser) {
        return reply.status(400).send({
          success: false,
          error: "User with this email already exists",
        });
      }

      const user = await userService.createUser(request.body);

      return reply.status(201).send({
        success: true,
        data: user,
        message: "User created successfully",
      });
    } catch (error) {
      console.error("Registration error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async refreshToken(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse<{ token: string }>> {
    try {
      const { refresh_token } = request.body as { refresh_token: string };

      if (!refresh_token) {
        return reply.status(400).send({
          success: false,
          error: "Refresh token is required",
        });
      }

      // Verify refresh token
      const decoded = require("jsonwebtoken").verify(
        refresh_token,
        process.env.JWT_SECRET
      );
      const user = await userService.getUserById(decoded.id);

      if (!user || !user.is_active) {
        return reply.status(401).send({
          success: false,
          error: "Invalid refresh token",
        });
      }

      const { token } = generateTokens(user);

      return reply.send({
        success: true,
        data: {
          token,
        },
      });
    } catch (error) {
      console.error("Refresh token error:", error);
      return reply.status(401).send({
        success: false,
        error: "Invalid refresh token",
      });
    }
  }

  async logout(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      // In a real application, you might want to blacklist the token
      // For now, we'll just return success
      return reply.send({
        success: true,
        message: "Logged out successfully",
      });
    } catch (error) {
      console.error("Logout error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async getProfile(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const user = await userService.getUserById(request.user!.id);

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
      console.error("Get profile error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }

  async updateProfile(
    request: FastifyRequest<{ Body: { name?: string; email?: string } }>,
    reply: FastifyReply
  ): Promise<ApiResponse> {
    try {
      const { name, email } = request.body;

      // Check if email is already taken by another user
      if (email && email !== request.user!.email) {
        const existingUser = await userService.getUserByEmail(email);
        if (existingUser) {
          return reply.status(400).send({
            success: false,
            error: "Email is already taken",
          });
        }
      }

      const updatedUser = await userService.updateUser(request.user!.id, {
        name,
        email,
      });

      return reply.send({
        success: true,
        data: updatedUser,
        message: "Profile updated successfully",
      });
    } catch (error) {
      console.error("Update profile error:", error);
      return reply.status(500).send({
        success: false,
        error: "Internal server error",
      });
    }
  }
}

export const authController = new AuthController();
