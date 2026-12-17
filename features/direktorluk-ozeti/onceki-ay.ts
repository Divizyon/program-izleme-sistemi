import { ayEtiketi, istanbulAyi, oncekiAy, type Ay } from "@/lib/aylik-degisim";
import type { Gun } from "@/lib/devam";
import { gelisimDonemMesaji, oncekiAyAlani } from "@/lib/onceki-ay-durumu";

import type { GelisimOkumasi } from "./gelisim-karti";
import { OZET_METRIKLERI } from "./metrikler";
import type { OncekiAyOkumasi } from "@/lib/onceki-ay-oku";
import type { OzetKartKodu } from "./ozet";

// Kartların önceki ay alanı (E8-T07 · IZL-US8.2.1, E8-T08 · IZL-US8.2.2):
// bu ayın canlı değeri, önceki ayın saklanan değeri (E8-T09) ve fark.

export const ONCEKI_AY_OKUNAMADI = "Önceki ay değeri okunamadı.";

export type OncekiAyModeli =
  | { durum: "mesaj"; buAyEtiketi: string; mesaj: string }
  | {
      durum: "deger";
      /** "Aralık 2026 (bugüne kadar)" */
      buAyEtiketi: string;
      /** "Kasım 2026" */
      oncekiAyEtiketi: string;
      /** "%60" ya da null (önceki ay verisi yok) */
      oncekiDeger: string | null;
      kismiEtiketi: string | null;
      /** "+6 puan" ya da "önceki ay verisi yok"; bu ayın değeri yoksa null. */
      farkMetni: string | null;
      /** ▲ ▼ = ; değişim yoksa null */
      isaret: string | null;
      /** "iyi yönde" / "kötü yönde"; renk tek başına anlam taşımasın diye. */
      anlamMetni: string | null;
      /** Ekran okuyucu: "Önceki aya göre 6 puan arttı, iyi yönde." */
      aciklama: string | null;
    };

const ISARET = { artis: "▲", azalis: "▼", degismedi: "=" } as const;

export function oncekiAyModeli(
  kod: OzetKartKodu,
  simdiki: number | null,
  okuma: OncekiAyOkumasi,
  an: Date,
  /** Program başlangıcı; önceki ay kısmiyse aralığı yazmak için. */
  programBaslangici: Gun | null,
): OncekiAyModeli {
  const buAy: Ay = istanbulAyi(an);
  const buAyEtiketi = ayEtiketi(buAy, buAy);
  if (okuma.durum === "hata") {
    return { durum: "mesaj", buAyEtiketi, mesaj: ONCEKI_AY_OKUNAMADI };
  }
  const m = OZET_METRIKLERI[kod];
  const onceki = okuma.degerler.get(m.anahtar) ?? null;
  const ay = oncekiAy(buAy);
  const alan = oncekiAyAlani({
    metrik: m.metrik,
    simdiki,
    onceki,
    buAy,
    kismiBaslangic:
      programBaslangici?.startsWith(`${ay}-`) === true
        ? programBaslangici
        : null,
  });
  const d = alan.degisim;
  return {
    durum: "deger",
    buAyEtiketi,
    oncekiAyEtiketi: alan.oncekiAyEtiketi,
    oncekiDeger: alan.oncekiDeger === null ? null : m.bicim(alan.oncekiDeger),
    kismiEtiketi: alan.kismiEtiketi,
    farkMetni: alan.farkMetni,
    isaret: d.durum === "var" ? ISARET[d.yon] : null,
    anlamMetni:
      d.durum === "var" && d.anlam !== "notr"
        ? d.anlam === "iyi"
          ? "iyi yönde"
          : "kötü yönde"
        : null,
    aciklama: d.durum === "var" ? d.aciklama : null,
  };
}

/** Gelişim kartı: bu ay yeni 360° dönemi yayımlanmadıysa mesaj (E8-T08). */
export function gelisimAyMesaji(
  okuma: GelisimOkumasi,
  an: Date,
): string | null {
  if (okuma.durum !== "okundu" || okuma.sonuc.durum !== "tamam") return null;
  return gelisimDonemMesaji(
    okuma.sonuc.satirlar.map((s) => s.published_at ?? null),
    istanbulAyi(an),
  );
}

/**
 * Katılım kartının aylık karşılaştırma grafiği (182): önceki ay ve bu ayın
 * devam oranı, kartın kendi sayılarıyla (bu ay: metrikDegerleri, önceki ay:
 * saklanan değer). Olmayan değer null kalır, sıfır gösterilmez. Önceki ay
 * okunamadıysa grafik yok (kartta zaten mesaj yazar).
 */
export function katilimAyKarsilastirmasi(
  simdiki: number | null,
  okuma: OncekiAyOkumasi,
  an: Date,
  programBaslangici: Gun | null,
): { ad: string; degerler: [number | null] }[] | null {
  const model = oncekiAyModeli(
    "katilim",
    simdiki,
    okuma,
    an,
    programBaslangici,
  );
  if (model.durum !== "deger" || okuma.durum !== "tamam") return null;
  const onceki =
    okuma.degerler.get(OZET_METRIKLERI.katilim.anahtar)?.deger ?? null;
  return [
    {
      ad: model.oncekiAyEtiketi,
      degerler: [onceki],
    },
    { ad: model.buAyEtiketi, degerler: [simdiki] },
  ];
}
