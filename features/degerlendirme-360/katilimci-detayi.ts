import type { MetinSatiri } from "@/lib/degerlendirme-360/ek-gorunumler";
import type {
  DonemGorunumu,
  IliskiGorunumu,
  PuanAlani,
} from "@/lib/degerlendirme-360/okuma";

// Katılımcı detayı (E5-T03; US-5.1.4 AC-2, 6, 7, 8 ve US-5.1.7 AC-1–7).
// Yalnızca Gelişim görünümünde (/degerlendirme), seçilen katılımcı için:
//
//   - Değerlendirici türüne göre puanlar (öz, akran, mentor, program
//     yürütücüsü) ve genel dönem puanı ayrı alanlarda; yetkinlik puanları ayrı
//     bir tabloda.
//   - Akran eşiği (akran-esigi.ts): 3'ten az akran varsa akran puanı ve genel
//     dönem puanı yerine "Akran sayısı yetersiz" yazılır ("veri yok" değil);
//     öz algıda fark ve etiket gösterilmez, nedeni yazılır.
//   - Öz algı: öz puan, diğerlerinin ortalaması (360'ın comparison_score'u),
//     fark (self_gap) ve etiket (self_gap_label). Etiket 360'ta hesaplanır,
//     burada yeniden hesaplanmaz. Öz ya da diğerlerinin puanı yoksa etiket
//     gösterilmez ve nedeni yazılır.
//   - Kim kime (yalnız Direktörlük; okuma.ts'te iliskiler null değilse):
//     her yetkinlikte hangi değerlendiricinin hangi puanı verdiği. Eşik yok.
//   - Açık uçlu cevaplar metin olarak (yetki okuma.ts'te; yalnız Direktörlük).
//
// Saf mantık; bileşen KatilimciDetayi.tsx'te.

export const KATILIMCI_DETAYI_METINLERI = {
  baslik: "Katılımcı detayı",
  akranYetersiz: "Akran sayısı yetersiz",
  ozYok: "Öz değerlendirme gelmedi",
  digerleriYok: "Diğerlerinin değerlendirmesi gelmedi",
  farkYok: "360 farkı vermedi",
  katilimciYok: "Bu dönemde katılımcı sonucu yok.",
} as const;

/** Değerlendirici türüne göre puanlar; sırası ekranda da bu. */
export const DEGERLENDIRICI_PUANLARI = [
  ["self_score", "Öz"],
  ["teammate_score", "Akran (ekip arkadaşı)"],
  ["mentor_score", "Mentor"],
  ["program_team_score", "Program yürütücüsü"],
] as const satisfies readonly (readonly [PuanAlani, string])[];

/** Kim kime tablosunda tür sırası; listede olmayan tür sona. */
const TUR_SIRASI = [
  "self",
  "teammate",
  "mentor",
  "program_team",
  "member_to_mentor",
  "member_to_program_team",
];

export type PuanHucresi =
  { tur: "deger"; deger: number } | { tur: "yok" } | { tur: "akranYetersiz" };

export interface KatilimciSecenegi {
  id: string;
  ad: string;
  ekip: string | null;
}

export interface YetkinlikPuaniSatiri {
  yetkinlik: string;
  /** 360'ın seviyesi. */
  seviye: string;
  /** competency_score; 360 vermezse null. */
  puan: number | null;
}

export interface OzAlgiSatiri {
  yetkinlik: string;
  oz: number | null;
  /** Diğerlerinin (akran, mentor, program yürütücüsü) ortalaması; 360'tan. */
  digerleri: number | null;
  /** Öz − diğerleri (360'ın self_gap'i); neden varsa null. */
  fark: number | null;
  /** "Kör nokta" / "Gizli güç"; neden varsa ya da 360 vermediyse null. */
  etiket: string | null;
  /** Fark ve etiketin neden gösterilmediği; gösteriliyorsa null. */
  neden: string | null;
}

export interface KimKimeSatiri {
  degerlendiren: string;
  tur: string;
  puan: number | null;
}

export interface KimKimeYetkinligi {
  yetkinlik: string;
  satirlar: KimKimeSatiri[];
}

export interface DegerlendirenSatiri {
  degerlendiren: string;
  tur: string;
  ortalama: number | null;
}

export interface KatilimciDetayiVerisi {
  ad: string;
  ekip: string | null;
  akranEsigiAltinda: boolean;
  /** Değerlendirici türüne göre puanlar (DEGERLENDIRICI_PUANLARI sırası). */
  turPuanlari: { ad: string; puan: PuanHucresi }[];
  genelPuan: PuanHucresi;
  yetkinlikPuanlari: YetkinlikPuaniSatiri[];
  ozAlgi: OzAlgiSatiri[];
  /** Yalnız Direktörlük; yetkisi yoksa null (gösterilmez). */
  kimKime: KimKimeYetkinligi[] | null;
  /** Değerlendirenler ve verdikleri ortalama; yetkisi yoksa null. */
  degerlendirenler: DegerlendirenSatiri[] | null;
  /** Açık uçlu cevaplar; okuma yetkisi vermediyse boş. */
  metinler: MetinSatiri[];
}

const tr = (a: string, b: string) => a.localeCompare(b, "tr");
const turSirasi = (kod: string) => {
  const i = TUR_SIRASI.indexOf(kod);
  return i === -1 ? TUR_SIRASI.length : i;
};

/** Seçili dönemlerde sonucu olan katılımcılar, ada göre. */
export function katilimciSecenekleri(
  donemler: readonly DonemGorunumu[],
): KatilimciSecenegi[] {
  const secenekler = new Map<string, KatilimciSecenegi>();
  const ekle = (id: string | null, ad: string | null, ekip: string | null) => {
    if (id === null || ad === null) return;
    const var_ = secenekler.get(id);
    if (!var_) secenekler.set(id, { id, ad, ekip });
    else if (var_.ekip === null && ekip !== null) var_.ekip = ekip;
  };
  for (const d of donemler) {
    for (const p of d.kisiPuanlari) ekle(p.katilimciId, p.katilimci, p.ekip);
    for (const s of d.kisiSeviyeleri) ekle(s.katilimciId, s.katilimci, s.ekip);
    for (const o of d.ozFarklari) ekle(o.katilimciId, o.katilimci, null);
    for (const r of d.rolSeviyeleri) ekle(r.katilimciId, r.katilimci, null);
  }
  return [...secenekler.values()].sort(
    (a, b) => tr(a.ad, b.ad) || tr(a.ekip ?? "", b.ekip ?? ""),
  );
}

function hucre(deger: number | null, akranYetersiz: boolean): PuanHucresi {
  if (akranYetersiz) return { tur: "akranYetersiz" };
  return deger === null ? { tur: "yok" } : { tur: "deger", deger };
}

/**
 * Öz algı satırı. Etiket 360'ın etiketidir; burada eşik uygulanmaz,
 * yalnızca veri eksikse ya da akran eşiği altındaysa gösterilmez.
 */
export function ozAlgiSatiri(s: {
  yetkinlik: string;
  oz: number | null;
  karsilastirma: number | null;
  fark: number | null;
  etiket: string | null;
  gizli: boolean;
}): OzAlgiSatiri {
  const M = KATILIMCI_DETAYI_METINLERI;
  const neden = s.gizli
    ? M.akranYetersiz
    : s.oz === null
      ? M.ozYok
      : s.karsilastirma === null
        ? M.digerleriYok
        : s.fark === null
          ? M.farkYok
          : null;
  return {
    yetkinlik: s.yetkinlik,
    oz: s.oz,
    // Eşik altında diğerlerinin ortalaması akran puanını açığa çıkarabilir.
    digerleri: s.gizli ? null : s.karsilastirma,
    fark: neden === null ? s.fark : null,
    etiket: neden === null ? s.etiket : null,
    neden,
  };
}

/**
 * Seçilen katılımcının detayı. `iliskiler` null ise (Direktörlük değil)
 * kim kime gösterilmez. Katılımcının seçili dönemlerde satırı yoksa null.
 */
export function katilimciDetayi(
  donemler: readonly DonemGorunumu[],
  iliskiler: readonly IliskiGorunumu[] | null,
  katilimciId: string,
): KatilimciDetayiVerisi | null {
  const secenek = katilimciSecenekleri(donemler).find(
    (s) => s.id === katilimciId,
  );
  if (!secenek) return null;

  const puanSatiri = donemler
    .flatMap((d) => d.kisiPuanlari)
    .find((p) => p.katilimciId === katilimciId);
  const ozFarklari = donemler
    .flatMap((d) => d.ozFarklari)
    .filter((s) => s.katilimciId === katilimciId);
  // Puan satırının işareti ya da öz farkı görünümünün işareti (peer_hidden
  // veya ilişki sayımı); ikisi de akran-esigi.ts'ten.
  const altinda =
    (puanSatiri?.akranEsigiAltinda ?? false) || ozFarklari.some((s) => s.gizli);
  const puan = (alan: PuanAlani) => puanSatiri?.puanlar[alan] ?? null;

  const turPuanlari = DEGERLENDIRICI_PUANLARI.map(([alan, ad]) => ({
    ad,
    puan: hucre(puan(alan), alan === "teammate_score" && altinda),
  }));

  const yetkinlikPuanlari = donemler
    .flatMap((d) => d.kisiSeviyeleri)
    .filter((s) => s.katilimciId === katilimciId)
    .map((s) => ({ yetkinlik: s.yetkinlik, seviye: s.seviye, puan: s.puan }))
    .sort((a, b) => tr(a.yetkinlik, b.yetkinlik));

  const ozAlgi = ozFarklari
    .map(ozAlgiSatiri)
    .sort((a, b) => tr(a.yetkinlik, b.yetkinlik));

  let kimKime: KimKimeYetkinligi[] | null = null;
  let degerlendirenler: DegerlendirenSatiri[] | null = null;
  if (iliskiler !== null) {
    const kendisi = iliskiler
      .filter((i) => i.degerlendirilenId === katilimciId)
      .sort(
        (a, b) =>
          turSirasi(a.turKodu) - turSirasi(b.turKodu) ||
          tr(a.degerlendiren, b.degerlendiren),
      );
    degerlendirenler = kendisi.map((i) => ({
      degerlendiren: i.degerlendiren,
      tur: i.tur,
      ortalama: i.ortalama,
    }));
    const gruplar = new Map<string, KimKimeSatiri[]>();
    for (const i of kendisi) {
      for (const p of i.yetkinlikPuanlari) {
        const liste = gruplar.get(p.yetkinlik) ?? [];
        liste.push({
          degerlendiren: i.degerlendiren,
          tur: i.tur,
          puan: p.puan,
        });
        gruplar.set(p.yetkinlik, liste);
      }
    }
    kimKime = [...gruplar]
      .map(([yetkinlik, satirlar]) => ({ yetkinlik, satirlar }))
      .sort((a, b) => tr(a.yetkinlik, b.yetkinlik));
  }

  return {
    ad: secenek.ad,
    ekip: secenek.ekip,
    akranEsigiAltinda: altinda,
    turPuanlari,
    genelPuan: hucre(puan("overall_score"), altinda),
    yetkinlikPuanlari,
    ozAlgi,
    kimKime,
    degerlendirenler,
    metinler: donemler
      .flatMap((d) => d.metinler)
      .filter((m) => m.katilimciId === katilimciId),
  };
}
