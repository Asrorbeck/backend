import { db } from "@/config/database";
import { User, CreateUserRequest, UpdateUserRequest } from "@/types";
import { hashPassword, comparePassword } from "@/utils/auth";

export class UserService {
  async getAllUsers(
    filters: { search?: string; role?: string } = {}
  ): Promise<User[]> {
    let query = `
      SELECT id, name, email, role, is_active, last_login, created_at, updated_at
      FROM users
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramIndex = 1;

    if (filters.search) {
      query += ` AND (name ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`;
      params.push(`%${filters.search}%`);
      paramIndex++;
    }

    if (filters.role) {
      query += ` AND role = $${paramIndex}`;
      params.push(filters.role);
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC`;

    const result = await db.query(query, params);
    return result.rows;
  }

  async getUserById(id: string): Promise<User | null> {
    const result = await db.query(
      "SELECT id, name, email, role, is_active, last_login, created_at, updated_at FROM users WHERE id = $1",
      [id]
    );
    return result.rows[0] || null;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const result = await db.query(
      "SELECT id, name, email, role, is_active, last_login, created_at, updated_at FROM users WHERE email = $1",
      [email]
    );
    return result.rows[0] || null;
  }

  async getUserWithPassword(
    email: string
  ): Promise<(User & { password_hash: string }) | null> {
    const result = await db.query(
      "SELECT id, name, email, role, is_active, last_login, created_at, updated_at, password_hash FROM users WHERE email = $1",
      [email]
    );
    return result.rows[0] || null;
  }

  async createUser(userData: CreateUserRequest): Promise<User> {
    const hashedPassword = await hashPassword(userData.password);

    const result = await db.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, is_active, last_login, created_at, updated_at`,
      [userData.name, userData.email, hashedPassword, userData.role]
    );

    return result.rows[0];
  }

  async updateUser(
    id: string,
    userData: UpdateUserRequest
  ): Promise<User | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (userData.name !== undefined) {
      fields.push(`name = $${paramIndex}`);
      values.push(userData.name);
      paramIndex++;
    }

    if (userData.email !== undefined) {
      fields.push(`email = $${paramIndex}`);
      values.push(userData.email);
      paramIndex++;
    }

    if (userData.role !== undefined) {
      fields.push(`role = $${paramIndex}`);
      values.push(userData.role);
      paramIndex++;
    }

    if (userData.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex}`);
      values.push(userData.is_active);
      paramIndex++;
    }

    if (fields.length === 0) {
      return this.getUserById(id);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await db.query(
      `UPDATE users SET ${fields.join(
        ", "
      )} WHERE id = $${paramIndex} RETURNING id, name, email, role, is_active, last_login, created_at, updated_at`,
      values
    );

    return result.rows[0] || null;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.query("DELETE FROM users WHERE id = $1", [id]);
    return result.rowCount > 0;
  }

  async updateLastLogin(id: string): Promise<void> {
    await db.query(
      "UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1",
      [id]
    );
  }

  async verifyPassword(email: string, password: string): Promise<User | null> {
    const user = await this.getUserWithPassword(email);
    if (!user) return null;

    const isValid = await comparePassword(password, user.password_hash);
    if (!isValid) return null;

    // Remove password_hash from response
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async getUserStats(): Promise<{
    total: number;
    byRole: Record<string, number>;
  }> {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN role = 'Administrator' THEN 1 END) as administrators,
        COUNT(CASE WHEN role = 'Operator' THEN 1 END) as operators,
        COUNT(CASE WHEN role = 'Viewer' THEN 1 END) as viewers
      FROM users
      WHERE is_active = true
    `);

    const stats = result.rows[0];
    return {
      total: parseInt(stats.total),
      byRole: {
        Administrator: parseInt(stats.administrators),
        Operator: parseInt(stats.operators),
        Viewer: parseInt(stats.viewers),
      },
    };
  }
}

export const userService = new UserService();

