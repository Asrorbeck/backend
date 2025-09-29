import { z } from "zod";

export const userSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(255, "Name must be less than 255 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["Administrator", "Operator", "Viewer"]),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const integrationSchema = z.object({
  nomi: z
    .string()
    .min(1, "Integration name is required")
    .max(500, "Name must be less than 500 characters"),
  vazirlik: z
    .string()
    .min(1, "Ministry/Organization is required")
    .max(255, "Ministry name must be less than 255 characters"),
  huquqiy_asos: z.string().min(1, "Legal basis is required"),
  texnologiya: z.enum(["REST", "SOAP", "MQ", "File exchange"]),
  status: z.enum(["Active", "Test", "Archived"]),
  sana: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  muddat: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  tavsif: z.string().optional(),
  tashkilot_turi: z.string().optional(),
  sorovlar_ortacha_oylik: z.number().int().positive().optional(),
  qaysi_tashkilot_tomondan: z.string().optional(),
  axborot_tizimi_nomi: z.string().optional(),
  tashkilot_shakli: z.string().optional(),
  asosiy_maqsad: z.string().optional(),
  normativ_huquqiy_hujjat: z.string().optional(),
  texnologik_yoriknoma_mavjudligi: z.boolean().optional(),
  maqlumot_almashish_sharti: z.string().optional(),
  mspd_manzil: z.string().optional(),
});

export const paginationSchema = z.object({
  page: z
    .string()
    .optional()
    .default("1")
    .transform((val) => parseInt(val) || 1)
    .pipe(z.number().int().positive()),
  limit: z
    .string()
    .optional()
    .default("10")
    .transform((val) => parseInt(val) || 10)
    .pipe(z.number().int().positive().max(100)),
  sort_by: z.string().optional(),
  sort_order: z.enum(["asc", "desc"]).optional(),
});

export const integrationFiltersSchema = paginationSchema.extend({
  search: z.string().optional(),
  vazirlik: z.string().optional(),
  texnologiya: z.enum(["REST", "SOAP", "MQ", "File exchange"]).optional(),
  status: z.enum(["Active", "Test", "Archived"]).optional(),
  tashkilot_shakli: z.string().optional(),
  normativ_huquqiy_hujjat: z.string().optional(),
  texnologik_yoriknoma_mavjudligi: z
    .string()
    .transform((val) => val === "true")
    .optional(),
  qaysi_tashkilot_tomondan: z.string().optional(),
  mspd_manzil: z.string().optional(),
  axborot_tizimi_nomi: z.string().optional(),
  date_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
    .optional(),
  date_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
    .optional(),
});

export const fileUploadSchema = z.object({
  integration_id: z.string().uuid("Invalid integration ID"),
});

export const settingsSchema = z.record(z.any());

export const uuidSchema = z.object({
  id: z.string().uuid("Invalid UUID format"),
});

export const validateSchema = <T>(schema: z.ZodSchema<T>, data: unknown): T => {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors
        .map((err) => `${err.path.join(".")}: ${err.message}`)
        .join(", ");
      throw new Error(`Validation error: ${errorMessage}`);
    }
    throw error;
  }
};
