export interface User {
  id: string;
  name: string;
  email: string;
  role: "Administrator" | "Operator" | "Viewer";
  is_active: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface Integration {
  id: string;
  nomi: string;
  vazirlik: string;
  huquqiy_asos: string;
  texnologiya: "REST" | "SOAP" | "MQ" | "File exchange";
  status: "Active" | "Test" | "Archived";
  sana: string;
  muddat: string;
  tavsif?: string;
  tashkilot_turi?: string;
  sorovlar_ortacha_oylik?: number;
  qaysi_tashkilot_tomondan?: string;
  axborot_tizimi_nomi?: string;
  tashkilot_shakli?: string;
  asosiy_maqsad?: string;
  normativ_huquqiy_hujjat?: string;
  texnologik_yoriknoma_mavjudligi?: boolean;
  maqlumot_almashish_sharti?: string;
  mspd_manzil?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface IntegrationFile {
  id: string;
  integration_id: string;
  filename: string;
  original_name: string;
  file_size: number;
  mime_type: string;
  minio_path: string;
  uploaded_by: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  user_name: string;
  action: string;
  integration_id?: string;
  integration_name?: string;
  changes?: Record<string, any>;
  timestamp: string;
}

export interface IntegrationVersion {
  id: string;
  integration_id: string;
  version: number;
  data: Partial<Integration>;
  changed_by: string;
  changed_at: string;
  change_reason?: string;
}

export interface Setting {
  id: string;
  key: string;
  value: any;
  description?: string;
  updated_by: string;
  updated_at: string;
}

export interface DashboardStats {
  total_integrations: number;
  active_integrations: number;
  test_integrations: number;
  archived_integrations: number;
  integrations_by_ministry: Record<string, number>;
  integrations_by_technology: Record<string, number>;
  recent_activity: AuditLog[];
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}

export interface IntegrationFilters extends PaginationQuery {
  search?: string;
  vazirlik?: string;
  texnologiya?: string;
  status?: string;
  tashkilot_shakli?: string;
  normativ_huquqiy_hujjat?: string;
  texnologik_yoriknoma_mavjudligi?: boolean;
  qaysi_tashkilot_tomondan?: string;
  mspd_manzil?: string;
  axborot_tizimi_nomi?: string;
  date_from?: string;
  date_to?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
  refresh_token: string;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  role: "Administrator" | "Operator" | "Viewer";
}

export interface UpdateUserRequest {
  name?: string;
  email?: string;
  role?: "Administrator" | "Operator" | "Viewer";
  is_active?: boolean;
}

export interface CreateIntegrationRequest {
  nomi: string;
  vazirlik: string;
  huquqiy_asos: string;
  texnologiya: "REST" | "SOAP" | "MQ" | "File exchange";
  status: "Active" | "Test" | "Archived";
  sana: string;
  muddat: string;
  tavsif?: string;
  tashkilot_turi?: string;
  sorovlar_ortacha_oylik?: number;
  qaysi_tashkilot_tomondan?: string;
  axborot_tizimi_nomi?: string;
  tashkilot_shakli?: string;
  asosiy_maqsad?: string;
  normativ_huquqiy_hujjat?: string;
  texnologik_yoriknoma_mavjudligi?: boolean;
  maqlumot_almashish_sharti?: string;
  mspd_manzil?: string;
}

export interface UpdateIntegrationRequest
  extends Partial<CreateIntegrationRequest> {}

export interface FileUploadRequest {
  integration_id: string;
  file: Buffer;
  filename: string;
  mime_type: string;
}

export interface UpdateSettingsRequest {
  [key: string]: any;
}

