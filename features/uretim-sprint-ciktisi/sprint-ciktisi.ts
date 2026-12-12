import {
  SPRINT_ZORUNLU_KAYNAK,
  urunDurumAdi,
  type MarketplaceUrunu,
  type UrunDurumu,
} from "@/lib/marketplace-urunleri";
import { formatGun } from "@/lib/tarih";

// Üretim görünümü: sprint bazında ürün çıktısı · E4-T05 (US-8: AC-08.1–08.4)
//
// Saf fonksiyon: veri okumaz. Ürünler T-4.3 okumasından, sprint eşlemesi
// T-4.4'ten gelir (lib/marketplace-urunleri.ts); sprint listesi ortak
// listedir (ortak.sprints).
//
// - Her sprint için yayımlanmış ve arşivlenmiş ürün sayısı ayrı ayrı verilir
//   (Beyza, 12 Aralık). Hiç ürünü olmayan sprint de listelenir (Beyza,
//   12 Aralık); sayıları 0 görünür.
// - Sprinti ortak listede bulunmayan ürün "Sprint bilinmiyor" grubuna girer.
//   Grup yalnızca içinde ürün varsa görünür.
// - Kaynağı Sprint case olmayan ürün sprint çıktısına girmez.
// - Geçmiş dönem ürünü bu sayılara girmez (listede ayrıca görünür; burada
//   yer almaz).

export const SPRINT_CIKTISI_METINLERI = {
  baslik: "Sprint bazında ürün çıktısı",
  yayimlanmis: "Yayımlanmış",
  arsivlenmis: "Arşivlenmiş",
  sprintBilinmiyor: "Sprint bilinmiyor",
  urunYok: "Bu sprintte ürün yok",
  sprintYok: "Henüz sprint yok",
} as const;

/** Ortak sprint listesinden bir sprint (ortak.sprints). */
export interface CiktiSprinti {
  id: string;
  ad: string;
  /** "YYYY-MM-DD" */
  baslangic: string;
  bitis: string;
}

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

/** "Sprint 3 · 08.12.2026 – 21.12.2026" */
export function sprintEtiketi(s: CiktiSprinti): string {
  return `${s.ad} · ${formatGun(s.baslangic)} – ${formatGun(s.bitis)}`;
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
  sprintler: readonly CiktiSprinti[],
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

  const sonuc = [...satirlar.values()];
  if (bilinmiyor.urunler.length > 0) sonuc.push(bilinmiyor);
  for (const s of sonuc) {
    s.urunler.sort(
      (a, b) => a.ad.localeCompare(b.ad, "tr-TR") || a.id.localeCompare(b.id),
    );
  }
  return sonuc;
}
