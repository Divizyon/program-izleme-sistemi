import type { Gun } from "@/lib/devam";
import {
  SPRINT_SECIMI_VARSAYILAN,
  type EkipListesiGirdisi,
  type EkipSatiri,
  type Program,
  type Sprint,
  type SprintSecimi,
} from "@/lib/ekip-listesi";

// Ekip listesi ekranının filtre ve seçim yardımcıları (T-46.1, T-59.1,
// T-60.1). Satır hesabı (ekipListesi, ekipSatiri, tipler) lib/ekip-listesi.ts'te;
// Program İlerlemesi (E6-T02) de onu kullandığı için oraya taşındı. Ekranın
// dosyaları ./liste'ten almaya devam etsin diye buradan da dışa verilir.
export * from "@/lib/ekip-listesi";

export const AKTIF_SPRINTLER = "Aktif sprintler";
export const TUM_EKIPLER = "Tüm ekipler";

/** Adreste sprint seçimi: ?sprint=<id>; yoksa "Aktif sprintler". */
export const SPRINT_PARAMETRESI = "sprint";

/**
 * Ekip filtresinden sonra görünen satırlar. Seçili ekip yoksa (Tüm ekipler)
 * hepsi. Durum özeti bu satırlardan hesaplanır; böylece durum sayılarının
 * toplamı listedeki ekip sayısına eşit kalır (AC-48.1).
 */
export function gorunenSatirlar(
  satirlar: readonly EkipSatiri[],
  seciliEkipAdlari: readonly string[],
): EkipSatiri[] {
  if (seciliEkipAdlari.length === 0) return [...satirlar];
  const secili = new Set(seciliEkipAdlari);
  return satirlar.filter((s) => secili.has(s.ad));
}

/**
 * Sprint ve ekip seçimine göre görünen satırlar (T-60.1, US-60). Ekip seçiliyse
 * yalnızca seçilen ekipler; o sprintte kartı olmayan seçili ekip 0 sayılarla
 * kalır (AC-60.3). Yalnızca sprint seçiliyse o sprinte katılan ekipler
 * (AC-60.1). İkisi de seçili değilse programın bütün ekipleri.
 */
export function kapsamSatirlari(
  girdi: Pick<EkipListesiGirdisi, "ekipSprintleri">,
  satirlar: readonly EkipSatiri[],
  sprintSecimi: SprintSecimi,
  seciliEkipAdlari: readonly string[],
): EkipSatiri[] {
  if (seciliEkipAdlari.length > 0 || sprintSecimi.tur === "aktif") {
    return gorunenSatirlar(satirlar, seciliEkipAdlari);
  }
  const katilanlar = new Set(
    girdi.ekipSprintleri
      .filter((es) => es.sprintId === sprintSecimi.sprint.id)
      .map((es) => es.ekip),
  );
  return satirlar.filter((s) => katilanlar.has(s.anahtar));
}

/** Sprint seçicisinin seçenekleri: programın sprintleri, en yeni başta. */
export function sprintSecenekleri(
  girdi: Pick<EkipListesiGirdisi, "sprintler">,
  programId: number,
): Sprint[] {
  return girdi.sprintler
    .filter((s) => s.programId === programId)
    .sort((a, b) => b.baslangic.localeCompare(a.baslangic));
}

/**
 * Adresteki ?sprint= değerini çözer. Programın sprintlerinden birinin kimliği
 * değilse (yoksa, bozuksa, başka programınsa) "Aktif sprintler".
 */
export function sprintSecimiOku(
  deger: string | string[] | undefined,
  girdi: Pick<EkipListesiGirdisi, "sprintler">,
  programId: number,
): SprintSecimi {
  if (typeof deger !== "string") return SPRINT_SECIMI_VARSAYILAN;
  const sprint = sprintSecenekleri(girdi, programId).find(
    (s) => String(s.id) === deger,
  );
  return sprint ? { tur: "sprint", sprint } : SPRINT_SECIMI_VARSAYILAN;
}

/**
 * Ekrandaki sayıların kapsamı: "Aktif sprintler · Tüm ekipler" ya da
 * "Sprint 6 · Program İzleme, Günlük". Seçili ekip yoksa Tüm ekipler.
 */
export function kapsamMetni(
  sprintSecimi: SprintSecimi,
  seciliEkipler: readonly string[],
): string {
  const sprint =
    sprintSecimi.tur === "aktif" ? AKTIF_SPRINTLER : sprintSecimi.sprint.ad;
  const ekipler =
    seciliEkipler.length === 0 ? TUM_EKIPLER : seciliEkipler.join(", ");
  return `${sprint} · ${ekipler}`;
}

/**
 * Program seçicisi: en yeni program başta. Başlangıç günü aynı olanlarda
 * bitişi daha geç olan, o da aynıysa kimliği büyük olan önce gelir; böylece
 * bugünü kapsayan birden çok program varsa (ör. seed ve gerçek takvim)
 * varsayılan seçim kısa seed programına değil gerçek programa düşer.
 */
export function programSecenekleri(programlar: readonly Program[]): Program[] {
  return [...programlar].sort(
    (a, b) =>
      b.baslangic.localeCompare(a.baslangic) ||
      b.bitis.localeCompare(a.bitis) ||
      b.id - a.id,
  );
}

/**
 * Adresteki ?program= değerini çözer. Geçerli bir program kimliği değilse
 * bugünü kapsayan program, o da yoksa en yeni program seçilir. Program yoksa null.
 */
export function seciliProgram(
  deger: string | string[] | undefined,
  programlar: readonly Program[],
  bugun: Gun,
): Program | null {
  if (typeof deger === "string") {
    const secilen = programlar.find((p) => String(p.id) === deger);
    if (secilen) return secilen;
  }
  const secenekler = programSecenekleri(programlar);
  return (
    secenekler.find((p) => p.baslangic <= bugun && bugun <= p.bitis) ??
    secenekler[0] ??
    null
  );
}

/** Ekip seçilmeden açılan listelerde her işin ekibi (Ekip sütunu, detay bağlantısı). */
export interface IsinEkibi {
  anahtar: string;
  ad: string;
}
