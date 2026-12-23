// Ürünler · program, kategori ve olgunluk (tuval "[21.12.2026 - 23.50 ~ ??]
// Sıla Aktaş : Ürünler · program, kategori ve olgunluk"). Saf hesap; veri
// features/uretim-urunleri/veri.ts'ten.
//
// Veri kuralları (Sprint ürünleri V8 ile aynı kaynak):
// - Program = categories.unit (Yazılım, Animasyon, Yeni Medya); kategori =
//   kategori adı.
// - Dönem = periods.name; "QA" test dönemleri yok. Dönemi ya da programı
//   olmayan ürün ekranda yer almaz.
// - Dönem seçimi kümülatiftir: seçilen döneme kadar (o dönem dahil) başlayan
//   bütün ürünler.
// - Olgunluk = Marketplace olgunluğu (Yayında, Beta, Demo, Durduruldu).
//   Olgunluğu girilmemiş ürüne örnek seviye verilir (ornekOlgunluk).

import { yuzdelik } from "@/lib/ornek-program-verisi";
import {
  MARKETPLACE_ADRESI,
  type OlgunlukSeviyesi,
} from "@/lib/urun-kurallari";

import { DALLAR, VERI_YOK, type DalKodu } from "./sprint-urunleri";
import { URETIM_METINLERI } from "./urunler";

export interface ProgramUrunu {
  id: string;
  ad: string;
  donem: string;
  dal: DalKodu;
  kategori: string;
  olgunluk: OlgunlukSeviyesi;
  /** Ürünün Marketplace sayfası; yoksa Marketplace ana sayfası. */
  baglanti: string;
  /** "Ad Soyad · Ekip" ya da yalnız ekip adı (kişi verisi rol matrisine göre). */
  altYazi: string;
  /** Kapak görselinin süreli bağlantısı; yoksa null (yer tutucu). */
  gorsel: string | null;
}

/** Olgunluk kutularının sırası ve tuvaldeki açıklamaları. */
export const OLGUNLUK_KUTULARI = [
  { kod: "live", ad: "Yayında", aciklama: "canlı bağlantısı var" },
  { kod: "beta", ad: "Beta", aciklama: "denemeye açık" },
  { kod: "demo", ad: "Demo", aciklama: "çalışan ilk sürüm" },
  { kod: "discontinued", ad: "Durduruldu", aciklama: "geliştirme bırakıldı" },
] as const satisfies readonly {
  kod: OlgunlukSeviyesi;
  ad: string;
  aciklama: string;
}[];

/**
 * ÖRNEK VERİ: olgunluğu Marketplace'te girilmemiş ürünün seviyesi (PO, 23
 * Aralık: 2024 Güz boş kalmasın). Ürün kimliğinden, her açılışta aynı; hiçbir
 * yere kaydedilmez, yalnız Ürünler ekranında. Gerçek seviyeler girilince silinir.
 */
export function ornekOlgunluk(urunId: string): OlgunlukSeviyesi {
  const n = yuzdelik(urunId);
  if (n < 45) return "live";
  if (n < 70) return "beta";
  return n < 90 ? "demo" : "discontinued";
}

/** Ürün satırlarından ekrana giden ürünler. */
export function programUrunleri(
  urunler: readonly {
    id: string;
    ad: string;
    kategori: string | null;
    olgunluk: OlgunlukSeviyesi | null;
    baglanti: string | null;
    uyeler: readonly string[];
    ekipAdi: string;
    gorseller: readonly string[];
  }[],
  dalDonem: ReadonlyMap<string, { dal: string | null; donem: string | null }>,
): ProgramUrunu[] {
  return urunler.flatMap((u) => {
    const ek = dalDonem.get(u.id);
    const dal = DALLAR.find((d) => d.kod === ek?.dal)?.kod;
    if (!ek?.donem || /^QA\b/i.test(ek.donem) || !dal) return [];
    return [
      {
        id: u.id,
        ad: u.ad,
        donem: ek.donem,
        dal,
        kategori: u.kategori ?? VERI_YOK,
        olgunluk: u.olgunluk ?? ornekOlgunluk(u.id),
        baglanti: u.baglanti ?? MARKETPLACE_ADRESI,
        altYazi: altYazi(u.uyeler, u.ekipAdi),
        gorsel: u.gorseller[0] ?? null,
      },
    ];
  });
}

/**
 * "Elif Aydın, Can Demir · Ekip Pusula"; üye yoksa yalnız ekip adı. Ortak
 * listede eşleşmeyen üye ("Eşleşmedi") alt yazıya girmez.
 */
export function altYazi(uyeler: readonly string[], ekipAdi: string): string {
  const adlar = uyeler
    .filter((a) => a !== URETIM_METINLERI.eslesmedi)
    .join(", ");
  return [adlar, ekipAdi].filter(Boolean).join(" · ");
}

/** Seçilen döneme kadar (dahil) başlayan ürünler; `sira` dönem listesindeki yer. */
export function kumulatif<T extends { donem: string }>(
  urunler: readonly T[],
  donemler: readonly { ad: string }[],
  sira: number,
): T[] {
  const icinde = new Set(donemler.slice(0, sira + 1).map((d) => d.ad));
  return urunler.filter((u) => icinde.has(u.donem));
}

/** Programın kategorileri: çoktan aza, eşitse ada göre. */
export function kategoriler(
  urunler: readonly ProgramUrunu[],
): { ad: string; sayi: number }[] {
  const sayac = new Map<string, number>();
  for (const u of urunler)
    sayac.set(u.kategori, (sayac.get(u.kategori) ?? 0) + 1);
  return [...sayac]
    .map(([ad, sayi]) => ({ ad, sayi }))
    .sort((a, b) => b.sayi - a.sayi || a.ad.localeCompare(b.ad, "tr"));
}

/**
 * Tuvaldeki iki sütunlu yerleşim: kutular sırayla, toplamı küçük ya da eşit
 * olan sütuna girer. Sütun genişliği toplamıyla orantılı (boşsa 1).
 */
export function ikiSutun<T extends { sayi: number }>(
  kutular: readonly T[],
): { sol: T[]; sag: T[]; solOran: number; sagOran: number } {
  const sol: T[] = [];
  const sag: T[] = [];
  let sl = 0;
  let sr = 0;
  for (const k of kutular) {
    if (sl <= sr) {
      sol.push(k);
      sl += k.sayi;
    } else {
      sag.push(k);
      sr += k.sayi;
    }
  }
  return { sol, sag, solOran: sl || 1, sagOran: sr || 1 };
}
