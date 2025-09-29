import * as XLSX from "xlsx";
import { Integration } from "@/types";

export const exportIntegrationsToExcel = (
  integrations: Integration[],
  filename: string = "integratsiyalar",
  visibleColumns: string[] = []
) => {
  // Barcha ustunlar ro'yxatini tayyorlaymiz
  const allColumns = [
    { key: "nomi", label: "Nomi" },
    { key: "vazirlik", label: "Vazirlik" },
    { key: "tashkilot_shakli", label: "Tashkilot shakli" },
    { key: "asosiy_maqsad", label: "Asosiy maqsad" },
    { key: "normativ_huquqiy_hujjat", label: "Normativ-huquqiy hujjat" },
    { key: "texnologik_yoriknoma_mavjudligi", label: "Texnologik yo'riqnoma" },
    { key: "texnologiya", label: "Texnologiya" },
    { key: "maqlumot_almashish_sharti", label: "Ma'lumot almashish sharti" },
    { key: "sorovlar_ortacha_oylik", label: "Oylik sorovlar" },
    { key: "qaysi_tashkilot_tomondan", label: "Ma'lumot beruvchi" },
    { key: "mspd_manzil", label: "MSPD manzili" },
    { key: "axborot_tizimi_nomi", label: "Axborot tizimi" },
    { key: "status", label: "Status" },
    { key: "created_at", label: "Yaratilgan sana" },
    { key: "updated_at", label: "Yangilangan sana" },
  ];

  // Faqat tanlangan ustunlarni olamiz
  const columns =
    visibleColumns.length > 0
      ? allColumns.filter((col) => visibleColumns.includes(col.key))
      : allColumns;

  // Ma'lumotlarni Excel formatiga o'tkazamiz
  const excelData = integrations.map((integration, index) => {
    const row: any = {
      "T/r": index + 1,
    };

    columns.forEach((column) => {
      let value = integration[column.key as keyof Integration];

      // Ma'lumotlarni formatlaymiz
      if (column.key === "texnologik_yoriknoma_mavjudligi") {
        value = value ? "Mavjud" : "Yo'q";
      } else if (column.key === "created_at" || column.key === "updated_at") {
        value = value ? new Date(value).toLocaleDateString("uz-UZ") : "";
      } else if (column.key === "sorovlar_ortacha_oylik") {
        value = typeof value === "number" ? value.toLocaleString() : value;
      }

      row[column.label] = value;
    });

    return row;
  });

  // Excel workbook yaratamiz
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.json_to_sheet(excelData);

  // Ustun kengliklarini dinamik ravishda sozlaymiz
  const columnWidthMap: Record<string, number> = {
    nomi: 30,
    vazirlik: 25,
    tashkilot_shakli: 20,
    asosiy_maqsad: 40,
    normativ_huquqiy_hujjat: 35,
    texnologik_yoriknoma_mavjudligi: 15,
    texnologiya: 15,
    maqlumot_almashish_sharti: 30,
    sorovlar_ortacha_oylik: 15,
    qaysi_tashkilot_tomondan: 25,
    mspd_manzil: 30,
    axborot_tizimi_nomi: 25,
    status: 12,
    created_at: 15,
    updated_at: 15,
  };

  const columnWidths = [
    { wch: 5 }, // T/r
    ...columns.map((col) => ({ wch: columnWidthMap[col.key] || 20 })),
  ];

  worksheet["!cols"] = columnWidths;

  // Worksheet'ni workbook'ga qo'shamiz
  XLSX.utils.book_append_sheet(workbook, worksheet, "Integratsiyalar");

  // Excel faylini buffer sifatida qaytaramiz
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
};

