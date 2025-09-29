import { db } from "@/config/database";
import {
  Integration,
  IntegrationFilters,
  CreateIntegrationRequest,
  UpdateIntegrationRequest,
} from "@/types";

export class IntegrationService {
  async getAllIntegrations(
    filters: IntegrationFilters = {}
  ): Promise<{ integrations: Integration[]; total: number }> {
    const {
      page = 1,
      limit = 10,
      sort_by = "created_at",
      sort_order = "desc",
      search,
      vazirlik,
      texnologiya,
      status,
      tashkilot_shakli,
      normativ_huquqiy_hujjat,
      texnologik_yoriknoma_mavjudligi,
      qaysi_tashkilot_tomondan,
      mspd_manzil,
      axborot_tizimi_nomi,
      date_from,
      date_to,
    } = filters;

    let whereClause = "WHERE 1=1";
    const params: any[] = [];
    let paramIndex = 1;

    // Search filter
    if (search) {
      whereClause += ` AND (
        nomi ILIKE $${paramIndex} OR 
        vazirlik ILIKE $${paramIndex} OR 
        texnologiya ILIKE $${paramIndex} OR 
        tashkilot_turi ILIKE $${paramIndex} OR 
        qaysi_tashkilot_tomondan ILIKE $${paramIndex} OR 
        axborot_tizimi_nomi ILIKE $${paramIndex} OR 
        tashkilot_shakli ILIKE $${paramIndex} OR 
        normativ_huquqiy_hujjat ILIKE $${paramIndex} OR 
        mspd_manzil ILIKE $${paramIndex}
      )`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    // Specific filters
    if (vazirlik) {
      whereClause += ` AND vazirlik = $${paramIndex}`;
      params.push(vazirlik);
      paramIndex++;
    }

    if (texnologiya) {
      whereClause += ` AND texnologiya = $${paramIndex}`;
      params.push(texnologiya);
      paramIndex++;
    }

    if (status) {
      whereClause += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (tashkilot_shakli) {
      whereClause += ` AND tashkilot_shakli = $${paramIndex}`;
      params.push(tashkilot_shakli);
      paramIndex++;
    }

    if (normativ_huquqiy_hujjat) {
      whereClause += ` AND normativ_huquqiy_hujjat ILIKE $${paramIndex}`;
      params.push(`%${normativ_huquqiy_hujjat}%`);
      paramIndex++;
    }

    if (texnologik_yoriknoma_mavjudligi !== undefined) {
      whereClause += ` AND texnologik_yoriknoma_mavjudligi = $${paramIndex}`;
      params.push(texnologik_yoriknoma_mavjudligi);
      paramIndex++;
    }

    if (qaysi_tashkilot_tomondan) {
      whereClause += ` AND qaysi_tashkilot_tomondan ILIKE $${paramIndex}`;
      params.push(`%${qaysi_tashkilot_tomondan}%`);
      paramIndex++;
    }

    if (mspd_manzil) {
      whereClause += ` AND mspd_manzil ILIKE $${paramIndex}`;
      params.push(`%${mspd_manzil}%`);
      paramIndex++;
    }

    if (axborot_tizimi_nomi) {
      whereClause += ` AND axborot_tizimi_nomi ILIKE $${paramIndex}`;
      params.push(`%${axborot_tizimi_nomi}%`);
      paramIndex++;
    }

    if (date_from) {
      whereClause += ` AND sana >= $${paramIndex}`;
      params.push(date_from);
      paramIndex++;
    }

    if (date_to) {
      whereClause += ` AND sana <= $${paramIndex}`;
      params.push(date_to);
      paramIndex++;
    }

    // Count total
    const countQuery = `SELECT COUNT(*) FROM integrations ${whereClause}`;
    const countResult = await db.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    // Get paginated results
    const offset = (page - 1) * limit;
    const orderBy = this.getOrderByClause(sort_by, sort_order);

    const dataQuery = `
      SELECT 
        i.*,
        u.name as created_by_name
      FROM integrations i
      LEFT JOIN users u ON i.created_by = u.id
      ${whereClause}
      ${orderBy}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    params.push(limit, offset);
    const dataResult = await db.query(dataQuery, params);

    return {
      integrations: dataResult.rows,
      total,
    };
  }

  async getIntegrationById(id: string): Promise<Integration | null> {
    const result = await db.query(
      `SELECT 
        i.*,
        u.name as created_by_name
      FROM integrations i
      LEFT JOIN users u ON i.created_by = u.id
      WHERE i.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  async createIntegration(
    integrationData: CreateIntegrationRequest,
    createdBy: string
  ): Promise<Integration> {
    const result = await db.query(
      `INSERT INTO integrations (
        nomi, vazirlik, huquqiy_asos, texnologiya, status, sana, muddat,
        tavsif, tashkilot_turi, sorovlar_ortacha_oylik, qaysi_tashkilot_tomondan,
        axborot_tizimi_nomi, tashkilot_shakli, asosiy_maqsad, normativ_huquqiy_hujjat,
        texnologik_yoriknoma_mavjudligi, maqlumot_almashish_sharti, mspd_manzil, created_by
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
      ) RETURNING *`,
      [
        integrationData.nomi,
        integrationData.vazirlik,
        integrationData.huquqiy_asos,
        integrationData.texnologiya,
        integrationData.status,
        integrationData.sana,
        integrationData.muddat,
        integrationData.tavsif,
        integrationData.tashkilot_turi,
        integrationData.sorovlar_ortacha_oylik,
        integrationData.qaysi_tashkilot_tomondan,
        integrationData.axborot_tizimi_nomi,
        integrationData.tashkilot_shakli,
        integrationData.asosiy_maqsad,
        integrationData.normativ_huquqiy_hujjat,
        integrationData.texnologik_yoriknoma_mavjudligi,
        integrationData.maqlumot_almashish_sharti,
        integrationData.mspd_manzil,
        createdBy,
      ]
    );

    return result.rows[0];
  }

  async updateIntegration(
    id: string,
    integrationData: UpdateIntegrationRequest
  ): Promise<Integration | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    Object.entries(integrationData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.getIntegrationById(id);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await db.query(
      `UPDATE integrations SET ${fields.join(
        ", "
      )} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    return result.rows[0] || null;
  }

  async deleteIntegration(id: string): Promise<boolean> {
    const result = await db.query("DELETE FROM integrations WHERE id = $1", [
      id,
    ]);
    return result.rowCount > 0;
  }

  async getIntegrationStats(): Promise<{
    total: number;
    active: number;
    test: number;
    archived: number;
    byMinistry: Record<string, number>;
    byTechnology: Record<string, number>;
  }> {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'Active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'Test' THEN 1 END) as test,
        COUNT(CASE WHEN status = 'Archived' THEN 1 END) as archived
      FROM integrations
    `);

    const ministryResult = await db.query(`
      SELECT vazirlik, COUNT(*) as count
      FROM integrations
      GROUP BY vazirlik
      ORDER BY count DESC
    `);

    const technologyResult = await db.query(`
      SELECT texnologiya, COUNT(*) as count
      FROM integrations
      GROUP BY texnologiya
      ORDER BY count DESC
    `);

    const stats = result.rows[0];
    const byMinistry: Record<string, number> = {};
    const byTechnology: Record<string, number> = {};

    ministryResult.rows.forEach((row) => {
      byMinistry[row.vazirlik] = parseInt(row.count);
    });

    technologyResult.rows.forEach((row) => {
      byTechnology[row.texnologiya] = parseInt(row.count);
    });

    return {
      total: parseInt(stats.total),
      active: parseInt(stats.active),
      test: parseInt(stats.test),
      archived: parseInt(stats.archived),
      byMinistry,
      byTechnology,
    };
  }

  private getOrderByClause(sortBy: string, sortOrder: string): string {
    const allowedSortFields = [
      "nomi",
      "vazirlik",
      "texnologiya",
      "status",
      "sana",
      "muddat",
      "created_at",
      "updated_at",
      "sorovlar_ortacha_oylik",
    ];

    const field = allowedSortFields.includes(sortBy) ? sortBy : "created_at";
    const order = sortOrder.toLowerCase() === "asc" ? "ASC" : "DESC";

    return `ORDER BY ${field} ${order}`;
  }
}

export const integrationService = new IntegrationService();

