import { db } from "@/config/database";
import { hashPassword } from "@/utils/auth";

async function seedDatabase() {
  try {
    console.log("Starting database seeding...");

    // Create default admin user
    const adminPassword = await hashPassword("admin123");
    const adminResult = await db.query(
      `INSERT INTO users (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      ["Administrator", "admin@cbu.uz", adminPassword, "Administrator", true]
    );

    let adminId = adminResult.rows[0]?.id;

    // If admin user already exists, get their ID
    if (!adminId) {
      const existingAdmin = await db.query(
        "SELECT id FROM users WHERE email = $1",
        ["admin@cbu.uz"]
      );
      adminId = existingAdmin.rows[0]?.id;
    }

    if (!adminId) {
      throw new Error("Failed to create or find admin user");
    }

    // Create sample integrations
    const sampleIntegrations = [
      {
        nomi: "Asaka Bank bilan to'lov tizimi integratsiyasi",
        vazirlik: "Asaka Bank",
        huquqiy_asos: "O'zR PV 2023-yil 15-son qarori",
        texnologiya: "REST",
        status: "Active",
        sana: "2024-01-15",
        muddat: "2025-01-15",
        tavsif: "Bank to'lovlarini boshqarish uchun integratsiya",
        tashkilot_turi: "Bank",
        sorovlar_ortacha_oylik: 15000,
        qaysi_tashkilot_tomondan: "Markaziy Bank",
        axborot_tizimi_nomi: "To'lov tizimi",
        tashkilot_shakli: "Xususiy tashkilot",
        asosiy_maqsad:
          "Markaziy Bank va Asaka Bank o'rtasida to'lov operatsiyalarini avtomatlashtirish",
        normativ_huquqiy_hujjat: "O'zR PV 2023-yil 15-son qarori",
        texnologik_yoriknoma_mavjudligi: true,
        maqlumot_almashish_sharti: "Sorov-javob",
        mspd_manzil: "mspd.cbu.uz/api/payments",
      },
      {
        nomi: "Xalq Banki bilan ma'lumot almashish",
        vazirlik: "Xalq Banki",
        huquqiy_asos: "O'zR PV 2023-yil 28-son qarori",
        texnologiya: "SOAP",
        status: "Test",
        sana: "2024-02-01",
        muddat: "2025-02-01",
        tavsif: "Bank mijozlari ma'lumotlarini olish",
        tashkilot_turi: "Bank",
        sorovlar_ortacha_oylik: 8500,
        qaysi_tashkilot_tomondan: "Xalq Banki",
        axborot_tizimi_nomi: "Mijozlar ma'lumotlari tizimi",
        tashkilot_shakli: "Davlat tashkiloti",
        asosiy_maqsad:
          "Xalq Banki va Markaziy Bank o'rtasida mijoz ma'lumotlarini tekshirish",
        normativ_huquqiy_hujjat: "O'zR PV 2023-yil 28-son qarori",
        texnologik_yoriknoma_mavjudligi: false,
        maqlumot_almashish_sharti: "Push",
        mspd_manzil: "mspd.cbu.uz/api/customers",
      },
      {
        nomi: "Agro Bank hisobot tizimi",
        vazirlik: "Agro Bank",
        huquqiy_asos: "O'zR PV 2023-yil 42-son qarori",
        texnologiya: "File exchange",
        status: "Archived",
        sana: "2024-03-10",
        muddat: "2025-03-10",
        tavsif: "Oylik bank hisobotlarini yuborish",
        tashkilot_turi: "Bank",
        sorovlar_ortacha_oylik: 1200,
        qaysi_tashkilot_tomondan: "Agro Bank",
        axborot_tizimi_nomi: "Hisobot tizimi",
        tashkilot_shakli: "Xususiy tashkilot",
        asosiy_maqsad: "Oylik hisobotlarni yuborish",
        normativ_huquqiy_hujjat: "O'zR PV 2023-yil 42-son qarori",
        texnologik_yoriknoma_mavjudligi: true,
        maqlumot_almashish_sharti: "Fayl almashinuvi",
        mspd_manzil: "mspd.cbu.uz/files/reports",
      },
    ];

    for (const integration of sampleIntegrations) {
      await db.query(
        `INSERT INTO integrations (
          nomi, vazirlik, huquqiy_asos, texnologiya, status, sana, muddat,
          tavsif, tashkilot_turi, sorovlar_ortacha_oylik, qaysi_tashkilot_tomondan,
          axborot_tizimi_nomi, tashkilot_shakli, asosiy_maqsad, normativ_huquqiy_hujjat,
          texnologik_yoriknoma_mavjudligi, maqlumot_almashish_sharti, mspd_manzil, created_by
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
        ) ON CONFLICT DO NOTHING`,
        [
          integration.nomi,
          integration.vazirlik,
          integration.huquqiy_asos,
          integration.texnologiya,
          integration.status,
          integration.sana,
          integration.muddat,
          integration.tavsif,
          integration.tashkilot_turi,
          integration.sorovlar_ortacha_oylik,
          integration.qaysi_tashkilot_tomondan,
          integration.axborot_tizimi_nomi,
          integration.tashkilot_shakli,
          integration.asosiy_maqsad,
          integration.normativ_huquqiy_hujjat,
          integration.texnologik_yoriknoma_mavjudligi,
          integration.maqlumot_almashish_sharti,
          integration.mspd_manzil,
          adminId,
        ]
      );
    }

    // Create sample audit logs
    const sampleAuditLogs = [
      {
        user_id: adminId,
        user_name: "Administrator",
        action: "Integratsiya yaratildi",
        integration_name: "Asaka Bank bilan to'lov tizimi integratsiyasi",
        changes: { nomi: "Asaka Bank bilan to'lov tizimi integratsiyasi" },
      },
      {
        user_id: adminId,
        user_name: "Administrator",
        action: "Integratsiya yaratildi",
        integration_name: "Xalq Banki bilan ma'lumot almashish",
        changes: { nomi: "Xalq Banki bilan ma'lumot almashish" },
      },
      {
        user_id: adminId,
        user_name: "Administrator",
        action: "Integratsiya yaratildi",
        integration_name: "Agro Bank hisobot tizimi",
        changes: { nomi: "Agro Bank hisobot tizimi" },
      },
    ];

    for (const log of sampleAuditLogs) {
      await db.query(
        `INSERT INTO audit_logs (user_id, user_name, action, integration_name, changes, timestamp)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT DO NOTHING`,
        [
          log.user_id,
          log.user_name,
          log.action,
          log.integration_name,
          JSON.stringify(log.changes),
          new Date().toISOString(),
        ]
      );
    }

    console.log("✅ Database seeding completed successfully");
    console.log("📧 Default admin credentials:");
    console.log("   Email: admin@cbu.uz");
    console.log("   Password: admin123");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  } finally {
    await db.closePool();
  }
}

seedDatabase();

