import type { Etkinlik, EtkinlikKaydi, Gun, KayitDurumu } from "./devam";
import { sifirlaGorunurMu } from "./filtreleri-sifirla";
import type { OrtakFiltre } from "./ortak-filtre";

// Boş ve eşleşmeyen filtre sonuçları · T-39.1 (US-39, AC-39.1–39.4)
//
// Seçili ekip ve tarih aralığında gösterilecek veri yoksa ekran tablo yerine
// iki mesajdan birini gösterir. Sıra:
//   1. Aralıkta program günü yok → PROGRAM_GUNU_YOK
//   2. Program günü var ama seçili ekiplerin o günlerde hiç katılım kaydı
//      yok → KAYIT_YOK (+ 'Filtreleri Sıfırla', T-38.1)
// İkisi birden geçerliyse ilk mesaj gösterilir. Kuralın yazılı hali
// docs/kurallar/bos-sonuc.md'de.
//
// "Katılım kaydı" etkinlik bazındadır (PO, 6 Aralık 2026; T-20.0): seçimde
// görünen bir katılımcıyla eşleşmiş ve seçili aralıktaki bir etkinliğe ait
// kayıt (Katıldı, Online, Katılmadı ya da Mazeretli). Kaynağın senkronu olsa
// bile kayıt yoksa mesaj çıkar. Program günü yalnızca 1. mesaj için kullanılır.

export type BosSonuc = "program_gunu_yok" | "kayit_yok";

export const BOS_SONUC_MESAJLARI: Record<BosSonuc, string> = {
  program_gunu_yok: "Bu tarih aralığında planlı program günü bulunmamaktadır",
  kayit_yok: "Seçili ekip ve tarih aralığı için katılım kaydı bulunamadı",
};

export interface BosSonucGirdisi {
  /** Tarih filtresiyle süzülmüş program günleri (programGunleriniSuz). */
  programGunleri: readonly Gun[];
  /** Seçimdeki katılımcıların aralıktaki etkinliklerde en az bir eşleşmiş kaydı var mı (etkinlikKaydiVarMi). */
  kayitVar: boolean;
}

const GECERLI_DURUMLAR: ReadonlySet<string> = new Set<KayitDurumu>([
  "attended",
  "absent",
  "excused",
  "online",
]);

export interface EtkinlikKaydiGirdisi {
  /** Tarih filtresiyle süzülmüş etkinlikler. */
  etkinlikler: readonly Etkinlik[];
  kayitlar: readonly EtkinlikKaydi[];
  /** Seçimde görünen (seçili ekiplerdeki aktif) katılımcılar. */
  katilimciIdleri: Iterable<string>;
}

/**
 * Seçimde görünen katılımcıların, verilen etkinliklerden en az birinde
 * eşleşmiş ve geçerli (dört değerden biri) kaydı var mı? Eşleşmemiş kayıtlar,
 * başka katılımcıların kayıtları ve listede olmayan etkinlikler sayılmaz.
 */
export function etkinlikKaydiVarMi(girdi: EtkinlikKaydiGirdisi): boolean {
  const katilimcilar = new Set(girdi.katilimciIdleri);
  const etkinlikler = new Set(girdi.etkinlikler.map((e) => e.id));
  return girdi.kayitlar.some(
    (k) =>
      k.katilimciId !== null &&
      katilimcilar.has(k.katilimciId) &&
      etkinlikler.has(k.etkinlikId) &&
      GECERLI_DURUMLAR.has(k.durum),
  );
}

/** Gösterilecek boş sonuç mesajı; veri varsa null. */
export function bosSonucDurumu(girdi: BosSonucGirdisi): BosSonuc | null {
  if (girdi.programGunleri.length === 0) return "program_gunu_yok";
  if (!girdi.kayitVar) return "kayit_yok";
  return null;
}

/**
 * 'Filtreleri Sıfırla' görünsün mü? Normalde yalnızca bir filtre
 * varsayılandan farklıysa (T-38.1). "Kayıt bulunamadı" mesajında filtre
 * varsayılanda olsa bile görünür (T-39.1).
 */
export function sifirlaGosterilsinMi(
  filtre: OrtakFiltre,
  bosSonuc: BosSonuc | null,
): boolean {
  return bosSonuc === "kayit_yok" || sifirlaGorunurMu(filtre);
}
