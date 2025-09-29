import { db } from "@/config/database";
import { AuditLog, IntegrationVersion } from "@/types";

export class AuditService {
  async logAction(logData: {
    user_id: string;
    user_name: string;
    action: string;
    integration_id?: string;
    integration_name?: string;
    changes?: any;
  }): Promise<void> {
    try {
      await db.query(
        `INSERT INTO audit_logs (user_id, user_name, action, integration_id, integration_name, changes)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          logData.user_id,
          logData.user_name,
          logData.action,
          logData.integration_id,
          logData.integration_name,
          logData.changes ? JSON.stringify(logData.changes) : null,
        ]
      );
    } catch (error) {
      console.error("Error logging audit action:", error);
    }
  }

  async getAuditLogs(
    filters: {
      page?: number;
      limit?: number;
      user_id?: string;
      integration_id?: string;
      action?: string;
      date_from?: string;
      date_to?: string;
    } = {}
  ): Promise<{ logs: AuditLog[]; total: number }> {
    const {
      page = 1,
      limit = 50,
      user_id,
      integration_id,
      action,
      date_from,
      date_to,
    } = filters;

    let whereClause = "WHERE 1=1";
    const params: any[] = [];
    let paramIndex = 1;

    if (user_id) {
      whereClause += ` AND user_id = $${paramIndex}`;
      params.push(user_id);
      paramIndex++;
    }

    if (integration_id) {
      whereClause += ` AND integration_id = $${paramIndex}`;
      params.push(integration_id);
      paramIndex++;
    }

    if (action) {
      whereClause += ` AND action ILIKE $${paramIndex}`;
      params.push(`%${action}%`);
      paramIndex++;
    }

    if (date_from) {
      whereClause += ` AND timestamp >= $${paramIndex}`;
      params.push(date_from);
      paramIndex++;
    }

    if (date_to) {
      whereClause += ` AND timestamp <= $${paramIndex}`;
      params.push(date_to);
      paramIndex++;
    }

    // Count total
    const countQuery = `SELECT COUNT(*) FROM audit_logs ${whereClause}`;
    const countResult = await db.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    // Get paginated results
    const offset = (page - 1) * limit;
    const dataQuery = `
      SELECT * FROM audit_logs
      ${whereClause}
      ORDER BY timestamp DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    params.push(limit, offset);
    const dataResult = await db.query(dataQuery, params);

    return {
      logs: dataResult.rows,
      total,
    };
  }

  async getRecentActivity(limit: number = 10): Promise<AuditLog[]> {
    const result = await db.query(
      `SELECT * FROM audit_logs
       ORDER BY timestamp DESC
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  }

  async getIntegrationVersions(
    integrationId: string
  ): Promise<IntegrationVersion[]> {
    const result = await db.query(
      `SELECT 
        iv.*,
        u.name as changed_by_name
      FROM integration_versions iv
      LEFT JOIN users u ON iv.changed_by = u.id
      WHERE iv.integration_id = $1
      ORDER BY iv.version DESC`,
      [integrationId]
    );
    return result.rows;
  }

  async createVersion(versionData: {
    integration_id: string;
    data: any;
    changed_by: string;
    change_reason?: string;
  }): Promise<IntegrationVersion> {
    // Get current max version
    const maxVersionResult = await db.query(
      "SELECT MAX(version) as max_version FROM integration_versions WHERE integration_id = $1",
      [versionData.integration_id]
    );

    const nextVersion = (maxVersionResult.rows[0].max_version || 0) + 1;

    const result = await db.query(
      `INSERT INTO integration_versions (integration_id, version, data, changed_by, change_reason)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        versionData.integration_id,
        nextVersion,
        JSON.stringify(versionData.data),
        versionData.changed_by,
        versionData.change_reason,
      ]
    );

    return result.rows[0];
  }

  async getAuditStats(): Promise<{
    totalLogs: number;
    uniqueUsers: number;
    recentLogs: number;
    actionCounts: Record<string, number>;
  }> {
    const totalResult = await db.query(
      "SELECT COUNT(*) as total FROM audit_logs"
    );
    const uniqueUsersResult = await db.query(
      "SELECT COUNT(DISTINCT user_id) as unique_users FROM audit_logs"
    );

    const weekAgo = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000
    ).toISOString();
    const recentResult = await db.query(
      "SELECT COUNT(*) as recent FROM audit_logs WHERE timestamp >= $1",
      [weekAgo]
    );

    const actionCountsResult = await db.query(`
      SELECT action, COUNT(*) as count
      FROM audit_logs
      GROUP BY action
      ORDER BY count DESC
    `);

    const actionCounts: Record<string, number> = {};
    actionCountsResult.rows.forEach((row) => {
      actionCounts[row.action] = parseInt(row.count);
    });

    return {
      totalLogs: parseInt(totalResult.rows[0].total),
      uniqueUsers: parseInt(uniqueUsersResult.rows[0].unique_users),
      recentLogs: parseInt(recentResult.rows[0].recent),
      actionCounts,
    };
  }

  async cleanupOldLogs(daysToKeep: number = 90): Promise<number> {
    const cutoffDate = new Date(
      Date.now() - daysToKeep * 24 * 60 * 60 * 1000
    ).toISOString();

    const result = await db.query(
      "DELETE FROM audit_logs WHERE timestamp < $1",
      [cutoffDate]
    );

    return result.rowCount || 0;
  }
}

export const auditService = new AuditService();

