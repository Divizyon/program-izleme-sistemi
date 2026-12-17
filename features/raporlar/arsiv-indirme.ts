import type { DosyaBicimi } from "@/lib/rapor-dosyasi";
import type { Oturum } from "@/lib/yetki";

import { ARSIV_METINLERI, arsivDosyaAdi, donemAdi } from "./arsiv";
import type { ArsivDosyasi } from "./arsiv-verisi";
import { raporlarErisimi } from "./erisim";

// Arşivdeki raporu yeniden indirme (E9-T07 · US-9.3.3 · AC-3, AC-4). Sıra:
// rol → istek doğrulama → saklanan dosya. Dosya değiştirilmeden döner:
// alındığı günkü hali; güncel veriyle yeniden üretilmez. Okuma dışarıdan
// gelir (arsiv-verisi.ts); route gerçeğini, testler sahtesini verir.

const MIME: Record<DosyaBicimi, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ArsivIndirmeSonucu =
  | { durum: 401 | 403 | 404 | 500; mesaj: string }
  | {
      durum: 200;
      baytlar: Uint8Array;
      mimeTuru: string;
      dosyaAdi: string;
    };

export async function arsivIndirmeIstegi(b: {
  oturum: Oturum | null;
  id: string;
  bicim: string | null;
  oku: (id: string, bicim: DosyaBicimi) => Promise<ArsivDosyasi>;
}): Promise<ArsivIndirmeSonucu> {
  const erisim = raporlarErisimi(b.oturum);
  if (erisim === 401) return { durum: 401, mesaj: "Giriş yapın." };
  if (erisim === 403) return { durum: 403, mesaj: "403 Yetkisiz Erişim" };

  const bicim = b.bicim === "xlsx" || b.bicim === "pdf" ? b.bicim : null;
  if (!UUID.test(b.id) || bicim === null) {
    return { durum: 404, mesaj: ARSIV_METINLERI.dosyaYok };
  }

  const dosya = await b.oku(b.id, bicim);
  if (dosya.durum === "yok") {
    return { durum: 404, mesaj: ARSIV_METINLERI.dosyaYok };
  }
  if (dosya.durum === "hata") {
    return { durum: 500, mesaj: ARSIV_METINLERI.acilamadi };
  }
  return {
    durum: 200,
    baytlar: dosya.baytlar,
    mimeTuru: MIME[bicim],
    dosyaAdi: arsivDosyaAdi(
      dosya.satir,
      donemAdi(dosya.satir, dosya.adlar),
      bicim,
    ),
  };
}
