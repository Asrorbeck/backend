import { db } from "@/config/database";
import {
  minioClient,
  ensureBucketExists,
  uploadFile,
  deleteFile,
  getFileUrl,
} from "@/config/minio";
import { config } from "@/config";
import { IntegrationFile } from "@/types";
import { v4 as uuidv4 } from "uuid";

export class FileService {
  async uploadFile(
    integrationId: string,
    file: Buffer,
    originalName: string,
    mimeType: string,
    uploadedBy: string
  ): Promise<IntegrationFile> {
    const fileId = uuidv4();
    const filename = `${fileId}_${originalName}`;
    const bucketName = config.minio.bucketName;

    // Upload to MinIO
    await uploadFile(bucketName, filename, file, file.length, {
      "Content-Type": mimeType,
      "Original-Name": originalName,
    });

    // Save file metadata to database
    const result = await db.query(
      `INSERT INTO integration_files (
        id, integration_id, filename, original_name, file_size, mime_type, minio_path, uploaded_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        fileId,
        integrationId,
        filename,
        originalName,
        file.length,
        mimeType,
        `${bucketName}/${filename}`,
        uploadedBy,
      ]
    );

    return result.rows[0];
  }

  async getFilesByIntegrationId(
    integrationId: string
  ): Promise<IntegrationFile[]> {
    const result = await db.query(
      "SELECT * FROM integration_files WHERE integration_id = $1 ORDER BY created_at DESC",
      [integrationId]
    );
    return result.rows;
  }

  async getFileById(fileId: string): Promise<IntegrationFile | null> {
    const result = await db.query(
      "SELECT * FROM integration_files WHERE id = $1",
      [fileId]
    );
    return result.rows[0] || null;
  }

  async deleteFile(fileId: string): Promise<boolean> {
    const file = await this.getFileById(fileId);
    if (!file) return false;

    try {
      // Delete from MinIO
      await deleteFile(config.minio.bucketName, file.filename);

      // Delete from database
      const result = await db.query(
        "DELETE FROM integration_files WHERE id = $1",
        [fileId]
      );
      return result.rowCount > 0;
    } catch (error) {
      console.error("Error deleting file:", error);
      return false;
    }
  }

  async getFileDownloadUrl(
    fileId: string,
    expiry: number = 3600
  ): Promise<string | null> {
    const file = await this.getFileById(fileId);
    if (!file) return null;

    try {
      return await getFileUrl(config.minio.bucketName, file.filename, expiry);
    } catch (error) {
      console.error("Error getting file URL:", error);
      return null;
    }
  }

  async getFileStream(fileId: string) {
    const file = await this.getFileById(fileId);
    if (!file) return null;

    try {
      return await minioClient.getObject(
        config.minio.bucketName,
        file.filename
      );
    } catch (error) {
      console.error("Error getting file stream:", error);
      return null;
    }
  }

  async getFileStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    byMimeType: Record<string, number>;
  }> {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total_files,
        SUM(file_size) as total_size,
        mime_type,
        COUNT(*) as count
      FROM integration_files
      GROUP BY mime_type
    `);

    const stats = result.rows[0];
    const byMimeType: Record<string, number> = {};

    result.rows.forEach((row) => {
      byMimeType[row.mime_type] = parseInt(row.count);
    });

    return {
      totalFiles: parseInt(stats.total_files) || 0,
      totalSize: parseInt(stats.total_size) || 0,
      byMimeType,
    };
  }

  async cleanupOrphanedFiles(): Promise<number> {
    // Find files that don't have corresponding integrations
    const orphanedFiles = await db.query(`
      SELECT f.* FROM integration_files f
      LEFT JOIN integrations i ON f.integration_id = i.id
      WHERE i.id IS NULL
    `);

    let deletedCount = 0;
    for (const file of orphanedFiles.rows) {
      try {
        await deleteFile(config.minio.bucketName, file.filename);
        await db.query("DELETE FROM integration_files WHERE id = $1", [
          file.id,
        ]);
        deletedCount++;
      } catch (error) {
        console.error(`Error cleaning up file ${file.id}:`, error);
      }
    }

    return deletedCount;
  }
}

export const fileService = new FileService();

