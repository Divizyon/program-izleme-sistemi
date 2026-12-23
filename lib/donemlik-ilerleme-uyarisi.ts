import type { IsaretTuru, YetkinlikIsareti } from "@/lib/ilerleme-isareti";
import { yetkinlikAdi } from "@/lib/yetkinlik-adlari";

// "Birden fazla dönem ilerleme yok" uyarısının kural fonksiyonu · E7-T03
// (AC-01.6). Kural: docs/kurallar/donemlik-ilerleme-uyarisi.md.
//
// Epic 7'nin kayıt katmanı (E7-T01) Uyarılar sayfası açıldığında ya da
// "Yenile"de her türün kural fonksiyonunu çağırır; fonksiyon o an süren
// durumları değeri ve eşiğiyle döndürür. Açma, değer güncelleme ve kapatma
// (seri kırılınca) E7-T01'in karşılaştırmasıdır; burada kayıt tutulmaz.
//
// "İlerleme yok" yeniden hesaplanmaz: E5-T06'nın dönem bazında işaretleri
// (`YetkinlikIsareti`) okunur. Seri, E5-T07'nin "ardışık dönem" kuralıyla
// sayılır: aynı konu (katılımcı ya da ekip) ve aynı yetkinlik için son
// dönemden geriye kesintisiz "ilerleme yok" ya da "geriledi" dönemleri
// (PO, 14.12: "geriledi" de seriye sayılır, seriyi kesmez). Yalnız işaretsiz
// dönem seriyi keser. Program düzeyi uyarı üretmez.
//
// Bir konu için tek uyarı (E7-T01: aynı konu ve tür için ikinci uyarı
// açılmaz): eşiği geçen yetkinlikler açıklamada sayılır, değer en uzun seridir.

/** Uyarı türünün kodu; E7-T01'in tür ayarı bu kodla tutulur. */
export const DONEMLIK_ILERLEME_YOK = "donemlik_ilerleme_yok";

/** İlk kurulumda tür kapalıdır (kart). */
export const DONEMLIK_ILERLEME_YOK_ILK_KURULUMDA_ACIK = false;

/** Düzenlenebilir eşik "dönem sayısı"nın varsayılanı (kart, E7-T06). */
export const VARSAYILAN_DONEM_SAYISI = 2;

/** Uyarının kaynak ekranı: 360° panelindeki ilerlemeyen yetkinlik listeleri. */
export const DONEMLIK_ILERLEME_YOK_KAYNAK = "/degerlendirme";

export type UyariKonuTuru = "katilimci" | "ekip";

/**
 * Kural fonksiyonunun döndürdüğü süren durum. Alanlar E7-T01'in kayıt
 * alanlarıdır (tür, konu, kısa açıklama, değer, eşik, kaynak ekran). Kayıt
 * tipine (lib/uyari.ts) çeviri, ekip adının kimliğe çevrilmesiyle birlikte
 * lib/uyari-donemlik-ilerleme.ts'te.
 */
export interface UyariDurumu {
  tur: typeof DONEMLIK_ILERLEME_YOK;
  konuTuru: UyariKonuTuru;
  /** Katılımcıda kişi kimliği; ekipte ekip adı (adaptör kimliğe çevirir). */
  konuId: string;
  konuAdi: string;
  /** Katılımcının ekibi; ekip uyarısında ekibin kendisi. */
  ekipAdi: string | null;
  aciklama: string;
  /** En uzun seri (dönem sayısı). */
  deger: number;
  /** Uyarının açıldığı dönem sayısı. */
  esik: number;
  kaynak: string;
  /** Eşiği geçen yetkinlikler (ekrandaki adıyla), uzun seri önce. */
  yetkinlikler: readonly { yetkinlikId: string; ad: string; donem: number }[];
}

export interface DonemlikIlerlemeGirdisi {
  /** Sonucu olan dönemler eskiden yeniye; sonuncusu güncel dönem. */
  donemler: readonly string[];
  /** E5-T06'nın dönem bazında işaretleri. */
  isaretler: readonly YetkinlikIsareti[];
  /** Tür açık mı (E7-T01 ayarı). Kapalıyken durum dönmez. */
  turAcik: boolean;
  /** Düzenlenebilir eşik; tam sayı ve en az 1 değilse varsayılan kullanılır. */
  donemSayisi: number;
}

/** Seriye sayılan işaretler: "geriledi" de sayılır (PO, 14.12). */
const SERIYE_SAYILAN: ReadonlySet<IsaretTuru> = new Set<IsaretTuru>([
  "ilerleme_yok",
  "geriledi",
]);

const tr = new Intl.Collator("tr", { sensitivity: "base" });

/** Geçerli dönem sayısı: tam sayı ve en az 1, değilse varsayılan. */
export function gecerliDonemSayisi(n: number): number {
  return Number.isInteger(n) && n >= 1 ? n : VARSAYILAN_DONEM_SAYISI;
}

export function donemlikIlerlemeYokAciklamasi(
  esik: number,
  yetkinlikler: readonly { ad: string; donem: number }[],
): string {
  const liste = yetkinlikler.map((y) => `${y.ad} (${y.donem} dönem)`);
  return `En az ${esik} dönemdir üst üste ilerleme yok ya da geriledi: ${liste.join(", ")}`;
}

interface Konu {
  turu: UyariKonuTuru;
  id: string;
  ad: string;
  ekipAdi: string | null;
}

function konuBul(i: YetkinlikIsareti): Konu | null {
  if (i.duzey === "katilimci" && i.katilimciId) {
    return {
      turu: "katilimci",
      id: i.katilimciId,
      ad: i.katilimciAdi ?? i.katilimciId,
      ekipAdi: i.ekipAdi,
    };
  }
  if (i.duzey === "ekip" && i.ekipId) {
    return {
      turu: "ekip",
      id: i.ekipId,
      ad: i.ekipAdi ?? i.ekipId,
      ekipAdi: i.ekipAdi ?? i.ekipId,
    };
  }
  return null;
}

/**
 * Güncel dönemde, en az `donemSayisi` dönemdir üst üste "ilerleme yok" ya da
 * "geriledi" olan katılımcı ve ekipler. Tür kapalıysa ya da dönem yoksa boş.
 */
export function donemlikIlerlemeYokDurumlari(
  g: DonemlikIlerlemeGirdisi,
): UyariDurumu[] {
  if (!g.turAcik || g.donemler.length === 0) return [];
  const esik = gecerliDonemSayisi(g.donemSayisi);
  const sira = new Map(g.donemler.map((d, i) => [d, i]));
  const son = g.donemler.length - 1;

  // konu → yetkinlik → seriye sayılan işaretli dönem sıraları
  const konular = new Map<
    string,
    {
      konu: Konu;
      yetkinlikler: Map<string, { ad: string; donemler: Set<number> }>;
    }
  >();
  for (const i of g.isaretler) {
    if (!SERIYE_SAYILAN.has(i.tur)) continue;
    const s = sira.get(i.donem);
    if (s === undefined) continue;
    const konu = konuBul(i);
    if (!konu) continue;
    const anahtar = `${konu.turu}\u0000${konu.id}`;
    let k = konular.get(anahtar);
    if (!k) konular.set(anahtar, (k = { konu, yetkinlikler: new Map() }));
    let y = k.yetkinlikler.get(i.yetkinlikId);
    if (!y) {
      k.yetkinlikler.set(
        i.yetkinlikId,
        (y = { ad: yetkinlikAdi(i.yetkinlikAdi), donemler: new Set() }),
      );
    }
    y.donemler.add(s);
  }

  const durumlar: UyariDurumu[] = [];
  for (const { konu, yetkinlikler } of konular.values()) {
    const gecenler: { yetkinlikId: string; ad: string; donem: number }[] = [];
    for (const [yetkinlikId, y] of yetkinlikler) {
      let n = 0;
      for (let s = son; s >= 0 && y.donemler.has(s); s--) n++;
      if (n >= esik) gecenler.push({ yetkinlikId, ad: y.ad, donem: n });
    }
    if (gecenler.length === 0) continue;
    gecenler.sort((a, b) => b.donem - a.donem || tr.compare(a.ad, b.ad));
    durumlar.push({
      tur: DONEMLIK_ILERLEME_YOK,
      konuTuru: konu.turu,
      konuId: konu.id,
      konuAdi: konu.ad,
      ekipAdi: konu.ekipAdi,
      aciklama: donemlikIlerlemeYokAciklamasi(esik, gecenler),
      deger: gecenler[0].donem,
      esik,
      kaynak: DONEMLIK_ILERLEME_YOK_KAYNAK,
      yetkinlikler: gecenler,
    });
  }
  return durumlar.sort(
    (a, b) =>
      (a.konuTuru === b.konuTuru ? 0 : a.konuTuru === "ekip" ? -1 : 1) ||
      tr.compare(a.konuAdi, b.konuAdi),
  );
}
