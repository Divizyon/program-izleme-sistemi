import { devamla } from "@/lib/devam-sayilari";
import {
  gelisimNedeni,
  katilimNedeni,
  uretimNedeni,
  type DikkatNedeni,
  type GelisimSayimi,
} from "@/lib/dikkat-isaretleri";
import {
  ekipSutunlari,
  type IlerlemeEkibi,
  type IlerlemeKaynaklari,
} from "@/lib/program-ilerlemesi";
import type { Sprint } from "@/lib/program-secimi";
import type { UyariDurumu, UyariKurali } from "@/lib/uyari";

// "Ekip dikkat" uyarısı · E6-T12 (F6.2 AC-01)
//
// Saf kural. Program İlerlemesi'nin dikkat işaretinin (E6-T05,
// lib/dikkat-isaretleri.ts) aynısı, aktif sprintte: ekip Epic 2'de Kritik
// (katılım; Sınırda işaretlenmez, ISARETLENEN_KATILIM_DURUMLARI), Epic 3'te Geride (üretim) ya da Epic 5'te
// İlerleme yok / Geriledi (gelişim) ise uyarı açılır. Epic 6 yeni eşik
// tanımlamaz. Selçuk, 15 Aralık: değer neden sayısı (1–3), açıklamada
// nedenler, eşik boş.
//   - Yalnız aktif sprint; aktif sprint yoksa uyarı yok.
//   - Konu ve squad_ref ekip kimliği; ad tutulmaz.
//   - Yalnız ekip düzeyi; kişi düzeyi veri girmez.

export const EKIP_DIKKAT = "ekip_dikkat";

/**
 * Hesap için okunamayan kaynak; hepsi okunduysa null. Bir kaynak okunamazsa
 * kural hata verir: Epic 7 türü "hesaplanamadı" sayar ve açık uyarılara
 * dokunmaz (PO, 14 Aralık). Ekrandaki gibi nedeni sessizce düşürmek, açık
 * uyarıyı yanlışlıkla kapatırdı.
 */
export function okunamayanKaynak(
  kaynaklar: IlerlemeKaynaklari,
  gelisimOkundu: boolean,
): "Günlük" | "ClickUp" | "360" | null {
  if (kaynaklar.katilim === null) return "Günlük";
  if (kaynaklar.uretim === null) return "ClickUp";
  if (!gelisimOkundu) return "360";
  return null;
}

/** Uyarının kaynak ekranı: Program İlerlemesi (Dikkat sütunu). */
export const EKIP_DIKKAT_BAGLANTISI = "/program/ilerleme";

export interface EkipDikkatGirdisi {
  /** Aktif sprintin aktif ekipleri (lib/program-ilerlemesi-secimi.ts). */
  ekipler: readonly IlerlemeEkibi[];
  /** Aktif sprint. */
  sprint: Sprint;
  kaynaklar: IlerlemeKaynaklari;
  kritikEsik: number;
  /** Ekip düzeyi gelişim işaretleri; 360 verisi yoksa null (gelişim işareti yok). */
  gelisimSayimlari: ReadonlyMap<number, GelisimSayimi> | null;
}

/** Ekiplerin dikkat nedenleri, ekranla aynı sırayla (katılım, üretim, gelişim). */
export function ekipDikkatNedenleri(
  g: EkipDikkatGirdisi,
): Map<number, DikkatNedeni[]> {
  const nedenler = new Map<number, DikkatNedeni[]>();
  for (const ekip of g.ekipler) {
    const sutunlar = ekipSutunlari(g.kaynaklar, ekip, g.sprint);
    const liste = [
      sutunlar.katilim.durum === "var"
        ? katilimNedeni(sutunlar.katilim.oran, g.kritikEsik)
        : null,
      sutunlar.uretim.durum === "var"
        ? uretimNedeni(sutunlar.uretim.ekipDurumu)
        : null,
      gelisimNedeni(g.gelisimSayimlari?.get(ekip.id)),
    ].filter((n): n is DikkatNedeni => n !== null);
    nedenler.set(ekip.id, liste);
  }
  return nedenler;
}

/** Nedeni olan her ekip için bir durum; değer neden sayısı, eşik boş. */
export function ekipDikkatDurumlari(
  nedenler: ReadonlyMap<number, readonly DikkatNedeni[]>,
): UyariDurumu[] {
  return [...nedenler.entries()]
    .filter(([, liste]) => liste.length > 0)
    .sort(([a], [b]) => a - b)
    .map(([ekipId, liste]) => ({
      tur: EKIP_DIKKAT,
      konu: { tur: "ekip", id: String(ekipId) },
      ekipRef: String(ekipId),
      aciklama: liste.map((n) => n.metin).join(", "),
      deger: liste.length,
      esik: null,
      baglanti: EKIP_DIKKAT_BAGLANTISI,
    }));
}

/**
 * Kural (UyariKurali). `oku` aktif sprint yoksa null döner (uyarı yok);
 * veri okunamazsa hata fırlatır: Epic 7 türü "hesaplanmadı" sayar ve açık
 * uyarılarına dokunmaz.
 */
export function ekipDikkatKurali(b: {
  oku(): Promise<EkipDikkatGirdisi | null>;
}): UyariKurali {
  return {
    tur: EKIP_DIKKAT,
    async hesapla() {
      const g = await b.oku();
      if (!g) return [];
      return devamla(g.kaynaklar.katilim?.devam, () =>
        ekipDikkatDurumlari(ekipDikkatNedenleri(g)),
      );
    },
  };
}
