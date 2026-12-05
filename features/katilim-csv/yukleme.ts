import { z } from "zod";

import { csvDogrula, csvMetniniCoz, type CsvSatirHatasi } from "@/lib/csv";

import { katilimCsvSemasi, type KatilimCsvSatiri } from "./sema";

// Yüklenen CSV dosyasının işlenmesi (T-1.4). Dosyayı kontrol eder, satırları
// katılım şemasıyla doğrular ve ekranda gösterilecek sonucu döner.
// Kaydetme henüz yok: T-1.1 (tablo) ve T-0.2 (ortak upsert) gelince geçerli
// satırlar buradan kaydedilecek.

/** Server Action gövde sınırı varsayılanı 1 MB; dosya bunun altında kalmalı. */
export const EN_BUYUK_DOSYA_BAYT = 900 * 1024;

const dosyaSemasi = z
  .instanceof(File, { error: "Bir CSV dosyası seçin." })
  .refine((d) => d.size > 0, { error: "Dosya boş." })
  .refine((d) => d.size <= EN_BUYUK_DOSYA_BAYT, {
    error: "Dosya 900 KB'tan büyük olamaz.",
  })
  .refine((d) => d.name.toLowerCase().endsWith(".csv"), {
    error: "Yalnızca .csv uzantılı dosya yüklenebilir.",
  });

export type YuklemeSonucu =
  | {
      /** Dosya seçilmedi ya da dosya kabul edilmedi (boyut, uzantı). */
      durum: "dosya_hatasi";
      mesaj: string;
    }
  | {
      /** Dosya okunamadı ya da başlıkta sütun eksik; hiçbir satır işlenmedi. */
      durum: "dosya_reddedildi";
      hatalar: CsvSatirHatasi[];
    }
  | {
      durum: "tamamlandi";
      gecerliSatirlar: Array<{ satir: number; veri: KatilimCsvSatiri }>;
      reddedilenSatirSayisi: number;
      /** Satır no, alan, hata kodu ve açıklama (AC-01.2). */
      hatalar: CsvSatirHatasi[];
    }
  | {
      /** Oturum yok (401) ya da rol bu ekrana yetmiyor (403). */
      durum: "yetkisiz";
      kod: 401 | 403;
    };

/** Formdan gelen dosyayı kontrol eder ve satırlarını doğrular. */
export async function csvDosyasiniIsle(girdi: unknown): Promise<YuklemeSonucu> {
  const dosya = dosyaSemasi.safeParse(girdi);
  if (!dosya.success) {
    return { durum: "dosya_hatasi", mesaj: dosya.error.issues[0].message };
  }

  const sonuc = csvDogrula(
    katilimCsvSemasi,
    csvMetniniCoz(await dosya.data.arrayBuffer()),
  );
  if (!sonuc.basarili) {
    return { durum: "dosya_reddedildi", hatalar: sonuc.hatalar };
  }
  return {
    durum: "tamamlandi",
    gecerliSatirlar: sonuc.gecerliSatirlar,
    reddedilenSatirSayisi: sonuc.reddedilenSatirSayisi,
    hatalar: sonuc.hatalar,
  };
}
