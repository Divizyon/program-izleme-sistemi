import {
  SPRINT_ZORUNLU_KAYNAK,
  urunDurumAdi,
  type MarketplaceUrunu,
  type UrunDurumu,
} from "@/lib/marketplace-urunleri";

import type { Gun } from "@/lib/devam";

import { sprintEtiketi, type SprintBilgisi } from "./urunler";

// Üretim görünümü: sprint bazında ürün çıktısı · E4-T05 (US-8: AC-08.1–08.4)
//
// Saf fonksiyon: veri okumaz. Ürünler T-4.3 okumasından, sprint eşlemesi
// T-4.4'ten gelir (lib/marketplace-urunleri.ts); sprint listesi ortak
// listedir (ortak.sprints, veri.ts).
//
// - Her sprint için yayımlanmış ve arşivlenmiş ürün sayısı ayrı ayrı verilir
//   (Beyza, 12 Aralık). Hiç ürünü olmayan sprint de listelenir (Beyza,
//   12 Aralık); sayıları 0 görünür.
// - Sprinti ortak listede bulunmayan ürün "Sprint bilinmiyor" grubuna girer.
//   Grup yalnızca içinde ürün varsa görünür.
// - Kaynağı Sprint case olmayan ürün sprint çıktısına girmez.
// - Geçmiş dönem ürünü bu sayılara girmez (ürün listesinde ayrıca görünür;
//   burada yer almaz).
// - Ekip üyeleri taşınmaz: bölüm kişi verisi göstermez.
// - Henüz başlamamış sprint, ürünü yoksa gösterilmez (PO Sıla Aktaş,
//   17 Aralık).

export const SPRINT_CIKTISI_METINLERI = {
  baslik: "Sprint bazında ürün çıktısı",
  yayimlanmis: "Yayımlanmış",
  arsivlenmis: "Arşivlenmiş",
  sprintBilinmiyor: "Sprint bilinmiyor",
  sprintYok: "Henüz sprint yok",
} as const;

export interface CiktiUrunu {
  id: string;
  ad: string;
  /** Marketplace sayfası; yoksa ad bağlantısız gösterilir. */
  baglanti: string | null;
  durum: UrunDurumu;
  durumAdi: string;
}

export interface SprintCiktisiSatiri {
  /** Sprint kimliği; "Sprint bilinmiyor" grubunda null. */
  sprintId: string | null;
  /** "Sprint 3 · 08.12.2026 – 21.12.2026" ya da "Sprint bilinmiyor". */
  etiket: string;
  yayimlanmis: number;
  arsivlenmis: number;
  urunler: CiktiUrunu[];
}

function bosSatir(
  sprintId: string | null,
  etiket: string,
): SprintCiktisiSatiri {
  return { sprintId, etiket, yayimlanmis: 0, arsivlenmis: 0, urunler: [] };
}

function ekle(satir: SprintCiktisiSatiri, u: MarketplaceUrunu): void {
  if (u.durum === "published") satir.yayimlanmis += 1;
  else satir.arsivlenmis += 1;
  satir.urunler.push({
    id: u.id,
    ad: u.ad,
    baglanti: u.baglanti,
    durum: u.durum,
    durumAdi: urunDurumAdi(u.durum),
  });
}

/**
 * Sprint başına ürün çıktısı: sprintler başlangıç gününe göre (aynı günde
 * kimliğe göre), ardından ürünü olan "Sprint bilinmiyor" grubu. Bir
 * sprintteki ürünler ada göre (tr-TR) sıralıdır.
 */
export function sprintCiktisi(
  urunler: readonly MarketplaceUrunu[],
  sprintler: readonly SprintBilgisi[],
  bugun?: Gun,
): SprintCiktisiSatiri[] {
  const sirali = [...sprintler].sort(
    (a, b) =>
      a.baslangic.localeCompare(b.baslangic) ||
      Number(a.id) - Number(b.id) ||
      a.id.localeCompare(b.id),
  );
  const satirlar = new Map(
    sirali.map((s) => [s.id, bosSatir(s.id, sprintEtiketi(s))]),
  );
  const bilinmiyor = bosSatir(null, SPRINT_CIKTISI_METINLERI.sprintBilinmiyor);

  for (const u of urunler) {
    if (u.gecmisDonem) continue;
    if (u.kaynak !== SPRINT_ZORUNLU_KAYNAK) continue;
    const satir =
      u.sprintEslesme === "eslesti" && u.sprintId !== null
        ? satirlar.get(String(u.sprintId))
        : undefined;
    ekle(satir ?? bilinmiyor, u);
  }

  const baslamamis = new Set(
    bugun === undefined
      ? []
      : sirali.filter((s) => s.baslangic > bugun).map((s) => s.id),
  );
  const sonuc = [...satirlar.values()].filter(
    (s) => s.urunler.length > 0 || !baslamamis.has(s.sprintId ?? ""),
  );
  if (bilinmiyor.urunler.length > 0) sonuc.push(bilinmiyor);
  for (const s of sonuc) {
    s.urunler.sort(
      (a, b) => a.ad.localeCompare(b.ad, "tr-TR") || a.id.localeCompare(b.id),
    );
  }
  return sonuc;
}
