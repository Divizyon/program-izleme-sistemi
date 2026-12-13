import type { EslesmisTalep } from "@/lib/talep-ekip-sprint";
import type { UyariDurumu } from "@/lib/uyari";
import { yanitDurumu } from "@/lib/yanit-suresi";

// "Talep yanıt bekliyor" uyarısı · E7-T02 (AC-01.6, 01.7, 05.3)
//
// Saf kural. Ekip bazında, belirlenen süreyi (Epic 7 eşiği talep_suresi_gun,
// varsayılan 10 gün) aşmış ve ilk yanıtı olmayan talepler sayılır; uyarıda bu
// sayı görünür.
//   - Talebin ekibi E6-T07'deki gibi (Sıla Ergezen, 14 Aralık): Epic 6 ve
//     Epic 7 aynı talebi aynı ekibe yazar. Ekibi olmayan talep sayılmaz.
//   - Yanıt durumu T-18.7'nin ortak hesabından (lib/yanit-suresi.ts): ilk
//     yanıtı olan talep sayıdan düşer. Sayı 0 olunca durum dönmez, uyarı
//     E7-T01'in uzlaştırmasıyla kapanır.
//   - Geri alınan (cancelled) talep sayılmaz.
//   - Süre: açılıştan bu yana geçen süre; iki an da zaman dilimli olduğu için
//     Türkiye saatiyle ölçülenle aynıdır. "Aşmış" = süreden uzun.
//   - Uyarıda yalnızca sayı ve süre var; talep sahibi ve içeriği yok.

export const TALEP_YANIT_BEKLIYOR = "talep_yanit_bekliyor";

/** Uyarının kaynak ekranı: Program İlerlemesi'ndeki Talep özeti (E6-T08). */
export const TALEP_UYARI_BAGLANTISI = "/program/ilerleme";

const GUN_MS = 24 * 60 * 60 * 1000;

export type BekleyenTalep = Pick<
  EslesmisTalep,
  "ekipId" | "acilisZamani" | "ilkYanitZamani" | "durum"
>;

/** "2 talep 10 günden uzun süredir yanıt bekliyor." */
export function talepUyariMetni(sayi: number, esikGun: number): string {
  return `${sayi} talep ${esikGun} günden uzun süredir yanıt bekliyor.`;
}

/** Talep, süreyi aşmış ve hâlâ ilk yanıtı yok mu. */
export function suresiAsildiMi(
  t: BekleyenTalep,
  simdi: Date,
  esikGun: number,
): boolean {
  if (t.durum === "cancelled") return false;
  if (yanitDurumu(t.ilkYanitZamani) !== "bekliyor") return false;
  const acilis = Date.parse(t.acilisZamani);
  if (Number.isNaN(acilis)) return false;
  return simdi.getTime() - acilis > esikGun * GUN_MS;
}

/**
 * Ekip başına bir durum: süreyi aşmış yanıtsız talep sayısı. Sayısı 0 olan
 * ekip için durum dönmez. Ekip adı bilinmiyorsa kimlik yazılır.
 */
export function talepYanitBekliyorDurumlari(
  talepler: readonly BekleyenTalep[],
  ekipAdlari: ReadonlyMap<number, string>,
  s: { simdi: Date; esikGun: number },
): UyariDurumu[] {
  const sayilar = new Map<number, number>();
  for (const t of talepler) {
    if (t.ekipId === null) continue;
    if (!suresiAsildiMi(t, s.simdi, s.esikGun)) continue;
    sayilar.set(t.ekipId, (sayilar.get(t.ekipId) ?? 0) + 1);
  }
  return [...sayilar.entries()]
    .sort(([a], [b]) => a - b)
    .map(([ekipId, sayi]) => ({
      tur: TALEP_YANIT_BEKLIYOR,
      konu: {
        tur: "ekip",
        id: String(ekipId),
        ad: ekipAdlari.get(ekipId) ?? String(ekipId),
      },
      aciklama: talepUyariMetni(sayi, s.esikGun),
      deger: sayi,
      esik: s.esikGun,
      baglanti: TALEP_UYARI_BAGLANTISI,
    }));
}
