import { birOndalik } from "@/lib/etkinlik-katilimi";

// Etkinlik katılım özeti · E10-T05 (US-10.2.2: AC-1–8 · US-10.2.4: AC-1–6)
//
// Seçili filtredeki etkinlikler için toplamlar, sprint etkinliklerinde ekip
// kırılımı ve düşük katılım vurgusu. Saf kurallar; kişi bilgisi tutulmaz,
// yalnızca sayılar ve ekip kimlikleri girer.
//
// Girdiler T10.3'ün (E10-T03) etkinlik başına sayılarından gelir: katılan =
// Katıldı + Online, kişi bir kez sayılır, eşleşmeyen kayıt katılana girmez;
// kesinleşme = etkinliğin ertesi günü 23:59 geçti. Kural belgesi:
// docs/kurallar/etkinlik-katilim-ozeti.md.

export const OZET_METINLERI = {
  toplamKatilan: "Toplam katılan",
  sprintKatilan: "Sprint etkinlikleri",
  sprintDisiKatilan: "Sprint dışı etkinlikler",
  toplamKayit: "Toplam kayıt",
  genelOran: "Genel katılım oranı",
  ekipKirilimi: "Ekip kırılımı (sprint etkinlikleri)",
  ekipYok: "Ekip bilgisi yok",
  gerceklesenYok: "Bu dönemde gerçekleşen etkinlik yok",
  sprintYok: "Bu dönemde sprint etkinliği yok",
  dusukKatilim: "Düşük katılım",
  dusukKatilimli: "Düşük katılımlı etkinlik",
  esik: (yuzde: number) => `Düşük katılım eşiği: %${yuzde}`,
} as const;

/**
 * Düşük katılım eşiği (yüzde). Ekrandan değiştirilmez; tek yerde tutulur ve
 * ekrandaki "Düşük katılım eşiği" yazısı da buradan gelir.
 */
export const DUSUK_KATILIM_ESIGI = 20;

/** Bir etkinliğin özete giren değerleri (T10.3'ün sayıları + ekip). */
export interface OzetEtkinligi {
  id: string;
  /** Planlanan bitiş geçti mi (T10.2 etkinlik durumu). */
  gerceklesti: boolean;
  /** Katılım verisi kesinleşti mi (ertesi gün 23:59 geçti, T10.3). */
  kesinlesti: boolean;
  /** Teknik Atölye (sprint etkinliği). */
  sprint: boolean;
  /** Katılan kişi sayısı; gerçekleşmemiş etkinlikte null. */
  katilan: number | null;
  /** Luma kayıt sayısı; kayıt yok ya da bilinmiyorsa null (T10.3). */
  kayit: number | null;
  /**
   * Sprint etkinliğinde katılanların etkinlik günündeki ekibi (ortak.squads.id),
   * katılan başına bir değer; ekibi bilinmeyen için null. Sprint dışı
   * etkinlikte kullanılmaz.
   */
  katilanEkipleri?: readonly (string | null)[];
}

/** Etkinlik katılım oranı (yuvarlanmamış yüzde); hesaplanamıyorsa null. */
export function katilimOrani(e: OzetEtkinligi): number | null {
  if (!e.gerceklesti || !e.kesinlesti || e.sprint) return null;
  if (e.katilan === null || e.kayit === null || e.kayit <= 0) return null;
  return (e.katilan / e.kayit) * 100;
}

/**
 * Düşük katılım: oranı hesaplanabilen (gerçekleşmiş, verisi kesinleşmiş,
 * kaydı olan, sprint dışı) etkinlikte oran eşiğin altında. Tam eşikte değil.
 * Yuvarlanmış oran kullanılmaz: %19,6 düşük katılımdır.
 */
export function dusukKatilimli(
  e: OzetEtkinligi,
  esik: number = DUSUK_KATILIM_ESIGI,
): boolean {
  const oran = katilimOrani(e);
  return oran !== null && oran < esik;
}

/** Seçili filtredeki düşük katılımlı etkinlik sayısı (plan özeti). */
export function dusukKatilimliSayisi(
  etkinlikler: readonly OzetEtkinligi[],
  esik: number = DUSUK_KATILIM_ESIGI,
): number {
  return etkinlikler.filter((e) => dusukKatilimli(e, esik)).length;
}

/** Listeyi yalnızca düşük katılımlı etkinliklere daraltır. */
export function dusukKatilimlilariSuz<T extends OzetEtkinligi>(
  etkinlikler: readonly T[],
  esik: number = DUSUK_KATILIM_ESIGI,
): T[] {
  return etkinlikler.filter((e) => dusukKatilimli(e, esik));
}

export interface KatilimToplamlari {
  /** Gerçekleşen etkinlik yoksa toplamlar yerine boş durum yazar. */
  gerceklesenVar: boolean;
  toplamKatilan: number;
  sprintKatilan: number;
  sprintDisiKatilan: number;
  /**
   * Sprint dışı, gerçekleşmiş, verisi kesinleşmiş ve kaydı olan etkinliklerin
   * kayıt ve katılan toplamı; genel oran bunlardan.
   */
  sprintDisiKayit: number;
  /** Bir ondalıklı yüzde (gösterim); hesaplanacak etkinlik yoksa null. */
  genelOran: number | null;
}

/**
 * Seçili filtre için toplamlar. Katılan yalnızca gerçekleşmiş etkinliklerden
 * gelir. Genel oran = oranı hesaplanabilen sprint dışı etkinliklerde toplam
 * katılan ÷ toplam kayıt (etkinlik oranlarının ortalaması değil).
 */
export function katilimToplamlari(
  etkinlikler: readonly OzetEtkinligi[],
): KatilimToplamlari {
  let sprintKatilan = 0;
  let sprintDisiKatilan = 0;
  let oranKatilan = 0;
  let oranKayit = 0;
  let gerceklesenVar = false;
  for (const e of etkinlikler) {
    if (!e.gerceklesti) continue;
    gerceklesenVar = true;
    const katilan = e.katilan ?? 0;
    if (e.sprint) sprintKatilan += katilan;
    else sprintDisiKatilan += katilan;
    if (katilimOrani(e) !== null) {
      oranKatilan += katilan;
      oranKayit += e.kayit!;
    }
  }
  return {
    gerceklesenVar,
    toplamKatilan: sprintKatilan + sprintDisiKatilan,
    sprintKatilan,
    sprintDisiKatilan,
    sprintDisiKayit: oranKayit,
    genelOran:
      oranKayit > 0 ? birOndalik((oranKatilan / oranKayit) * 100) : null,
  };
}

export interface EkipSatiri {
  /** ortak.squads.id; "Ekip bilgisi yok" satırında null. */
  ekipId: string | null;
  ad: string;
  katilan: number;
}

export type EkipKirilimi =
  | { durum: "sprint_yok" }
  | { durum: "var"; satirlar: EkipSatiri[]; toplam: number };

const adSiralamasi = new Intl.Collator("tr-TR", { sensitivity: "base" });

/**
 * Sprint etkinliklerinde ekip başına katılan sayısı.
 *   - Yalnızca sprint etkinlikleri; sprint dışı katılım girmez.
 *   - Ekip, kişinin etkinlik tarihindeki sprint ekibidir (Günlük verir).
 *   - Ekibi bilinmeyen ya da adı bulunamayan "Ekip bilgisi yok" satırına
 *     girer ve toplamdan düşmez; bu satır en sondadır.
 *   - Ekip büyüklüğü payda olmaz; ekipler adına göre sıralanır.
 *   - Satırların toplamı sprint etkinliklerinin katılan toplamına eşittir.
 *   - Filtrede sprint etkinliği yoksa "sprint_yok".
 * Sprint düzeninde çalışmayan programda (Animasyon, Yeni Medya) kapsam
 * "hepsi"dir: bütün etkinlikler sayılır.
 */
export function ekipKirilimi(
  etkinlikler: readonly OzetEtkinligi[],
  ekipAdlari: ReadonlyMap<string, string>,
  kapsam: "sprint" | "hepsi" = "sprint",
): EkipKirilimi {
  const sprintler = etkinlikler.filter((e) => kapsam === "hepsi" || e.sprint);
  if (sprintler.length === 0) return { durum: "sprint_yok" };

  const sayilar = new Map<string, number>();
  let bilinmeyen = 0;
  let toplam = 0;
  for (const e of sprintler) {
    if (!e.gerceklesti) continue;
    const katilan = e.katilan ?? 0;
    // Katılan sayısı esastır: ekip listesi kısaysa eksik kalanlar "Ekip
    // bilgisi yok"a girer, uzunsa fazlası sayılmaz. Böylece satırların
    // toplamı her zaman sprint etkinliklerinin katılan toplamına eşittir.
    const ekipler = (e.katilanEkipleri ?? []).slice(0, katilan);
    for (const ekip of ekipler) {
      if (ekip !== null && ekipAdlari.has(ekip)) {
        sayilar.set(ekip, (sayilar.get(ekip) ?? 0) + 1);
      } else bilinmeyen++;
    }
    bilinmeyen += katilan - ekipler.length;
    toplam += katilan;
  }

  const satirlar: EkipSatiri[] = [...sayilar]
    .map(([ekipId, katilan]) => ({
      ekipId,
      ad: ekipAdlari.get(ekipId)!,
      katilan,
    }))
    .sort((a, b) => adSiralamasi.compare(a.ad, b.ad));
  if (bilinmeyen > 0) {
    satirlar.push({
      ekipId: null,
      ad: OZET_METINLERI.ekipYok,
      katilan: bilinmeyen,
    });
  }
  return { durum: "var", satirlar, toplam };
}
