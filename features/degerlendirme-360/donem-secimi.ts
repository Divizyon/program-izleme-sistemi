import { formatGun, formatTarih } from "@/lib/tarih";

import type { DonemGorunumu, DonemKaynagi } from "./okuma";

// Dönem seçimi ve güncellik · E5-T01 (US-5.1.1: AC-1–6, US-5.1.5: AC-1–3)
//
// 360°'ta dönem sprint × ekiptir: her ekibin her sprintte ayrı bir dönem
// kimliği vardır. Program İzleme'de seçici sprint başına bir seçenek
// gösterir; o sprintin bütün ekip dönemleri birlikte seçilir, ekip ve program
// sonuçları bu dönemlerden gelir (karar: Muzaffer Payas, 12 Aralık). Aynı
// sprintte farklı kaynaktan (ör. aktarılan akran değerlendirmesi) dönem
// varsa ayrı seçenek olur. Sprinti olmayan (aktarılan eski) dönem kendi
// kimliğiyle tek başına bir seçenektir. Dönemler 360°'ın dönem kimliğiyle
// tanınır (PO, 10 Aralık): seçenek, içindeki dönem kimliklerini taşır.

/** Kaynak adı seçenek adına yalnızca sistem dışı dönemlerde eklenir. */
const KAYNAK_EKLERI: Readonly<Record<DonemKaynagi, string | null>> = {
  system: null,
  baseline_inventory: "Başlangıç envanteri",
  peer_import: "Aktarılan akran değerlendirmesi",
};

export interface DonemSecenegi {
  /** Seçeneğin kimliği: "sprint:<id>:<kaynak>" ya da "donem:<360 dönem kimliği>". */
  anahtar: string;
  /** Seçicide görünen ad: sprint adı (sistem dışı kaynakta kaynak adıyla). */
  ad: string;
  /** Sprintin ilk ve son günü ("YYYY-AA-GG"); bilinmiyorsa null. */
  baslangic: string | null;
  bitis: string | null;
  /** Bu seçenekteki 360° dönem kimlikleri (sprintteki ekip dönemleri). */
  donemIdleri: string[];
  /** Seçenekteki dönemlerin en son yayım zamanı (ISO); yoksa null. */
  yayimTarihi: string | null;
}

export interface SonYayimlanan {
  ad: string;
  /** ISO */
  tarih: string;
}

function enBuyuk(a: string | null, b: string | null): string | null {
  if (a === null) return b;
  if (b === null) return a;
  return a > b ? a : b;
}

function secenekAdi(d: DonemGorunumu): string {
  const temel = d.sprintAdi ?? d.baslik;
  const ek = KAYNAK_EKLERI[d.kaynak];
  return ek ? `${temel} · ${ek}` : temel;
}

/**
 * Seçenekler, en yeni üstte: sprintin başlangıç günü yeniden eskiye; gün
 * bilinmiyorsa yayım zamanı; ikisi de yoksa en alta. Eşitlikte ad sırası.
 */
export function donemSecenekleri(
  donemler: readonly DonemGorunumu[],
): DonemSecenegi[] {
  const secenekler = new Map<string, DonemSecenegi>();
  for (const d of donemler) {
    const anahtar = d.sprintId
      ? `sprint:${d.sprintId}:${d.kaynak}`
      : `donem:${d.donemId}`;
    const s = secenekler.get(anahtar) ?? {
      anahtar,
      ad: secenekAdi(d),
      baslangic: null,
      bitis: null,
      donemIdleri: [],
      yayimTarihi: null,
    };
    s.donemIdleri.push(d.donemId);
    s.baslangic ??= d.sprintBaslangic;
    s.bitis ??= d.sprintBitis;
    s.yayimTarihi = enBuyuk(s.yayimTarihi, d.yayimTarihi);
    secenekler.set(anahtar, s);
  }
  const siraAnahtari = (s: DonemSecenegi) => s.baslangic ?? s.yayimTarihi ?? "";
  return [...secenekler.values()]
    .map((s) => ({ ...s, donemIdleri: [...s.donemIdleri].sort() }))
    .sort(
      (a, b) =>
        siraAnahtari(b).localeCompare(siraAnahtari(a)) ||
        a.ad.localeCompare(b.ad, "tr"),
    );
}

/**
 * Açılışta seçili seçenek: sonucu gelmiş en son dönem, yani listenin ilki.
 * Önceki seçim hâlâ listedeyse o korunur (Yenile sonrası); listeden
 * kalktıysa (ör. yayından kaldırıldı) ilk seçeneğe dönülür. Liste boşsa null.
 */
export function seciliSecenek(
  secenekler: readonly DonemSecenegi[],
  onceki: string | null,
): DonemSecenegi | null {
  return secenekler.find((s) => s.anahtar === onceki) ?? secenekler[0] ?? null;
}

/** Seçenekteki dönemler; seçenek yoksa boş. */
export function secilenDonemler<T extends { donemId: string }>(
  donemler: readonly T[],
  secenek: DonemSecenegi | null,
): T[] {
  if (secenek === null) return [];
  const idler = new Set(secenek.donemIdleri);
  return donemler.filter((d) => idler.has(d.donemId));
}

/** "08.12.2026 – 21.12.2026"; gün bilinmiyorsa null. */
export function tarihAraligiMetni(s: DonemSecenegi): string | null {
  if (!s.baslangic || !s.bitis) return null;
  try {
    return `${formatGun(s.baslangic)} – ${formatGun(s.bitis)}`;
  } catch {
    return null;
  }
}

/** Ekranın güncellik satırı: en son yayımlanan dönem ve yayım tarihi. */
export function sonYayimlanan(
  donemler: readonly DonemGorunumu[],
): SonYayimlanan | null {
  let son: DonemGorunumu | null = null;
  for (const d of donemler) {
    if (d.yayimTarihi === null) continue;
    if (son === null || d.yayimTarihi > son.yayimTarihi!) son = d;
  }
  return son ? { ad: secenekAdi(son), tarih: son.yayimTarihi! } : null;
}

/** "Son yayımlanan dönem: Sprint 4 · 12 Aralık 2026" */
export function sonYayimlananMetni(s: SonYayimlanan | null): string {
  if (s === null) return "Son yayımlanan dönem: henüz yok";
  let tarih = s.tarih;
  try {
    tarih = formatTarih(s.tarih);
  } catch {
    // Biçimlenemeyen zaman olduğu gibi yazılır.
  }
  return `Son yayımlanan dönem: ${s.ad} · ${tarih}`;
}
