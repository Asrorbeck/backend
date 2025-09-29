import { Client } from "minio";
import { config } from "./index";

export const minioClient = new Client({
  endPoint: config.minio.endpoint,
  port: config.minio.port,
  useSSL: config.minio.useSSL,
  accessKey: config.minio.accessKey,
  secretKey: config.minio.secretKey,
});

export const ensureBucketExists = async (bucketName: string) => {
  try {
    const exists = await minioClient.bucketExists(bucketName);
    if (!exists) {
      await minioClient.makeBucket(bucketName, "us-east-1");
      console.log(`Bucket ${bucketName} created successfully`);
    }
  } catch (error) {
    console.error("Error ensuring bucket exists:", error);
    throw error;
  }
};

export const uploadFile = async (
  bucketName: string,
  objectName: string,
  stream: Buffer,
  size: number,
  metaData?: any
) => {
  try {
    await ensureBucketExists(bucketName);
    const result = await minioClient.putObject(
      bucketName,
      objectName,
      stream,
      size,
      metaData
    );
    return result;
  } catch (error) {
    console.error("Error uploading file:", error);
    throw error;
  }
};

export const getFile = async (bucketName: string, objectName: string) => {
  try {
    return await minioClient.getObject(bucketName, objectName);
  } catch (error) {
    console.error("Error getting file:", error);
    throw error;
  }
};

export const deleteFile = async (bucketName: string, objectName: string) => {
  try {
    await minioClient.removeObject(bucketName, objectName);
  } catch (error) {
    console.error("Error deleting file:", error);
    throw error;
  }
};

export const getFileUrl = async (
  bucketName: string,
  objectName: string,
  expiry: number = 7 * 24 * 60 * 60
) => {
  try {
    return await minioClient.presignedGetObject(bucketName, objectName, expiry);
  } catch (error) {
    console.error("Error getting file URL:", error);
    throw error;
  }
};

