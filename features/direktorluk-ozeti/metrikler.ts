import type { Metrik } from "@/lib/aylik-degisim";
import { oranHesapla } from "@/lib/devam";
import type { HedefGerceklesenVerisi } from "@/lib/hedef-gerceklesen-oku";
import { programGelisimOrtalamasi } from "@/lib/program-gelisim-ortalamasi";
import { talepYanitOzeti } from "@/lib/talep-yanit-ortalamasi";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";

import type { DestekOkumasi } from "./destek-karti";
import type { GelisimOkumasi } from "./gelisim-karti";
import {
  programDevami,
  uretimSayilari,
  type KatilimOkumasi,
  type UretimOkumasi,
} from "./katilim-uretim";
import type { OzetKartKodu } from "./ozet";

// Ay sonu değerleri (E8-T09) ve önceki aya göre değişim (E8-T07): kart başına
// tek metrik. Değer kartın gösterdiği sayının kendisidir; ay sonu kaydı ile
// kart aynı hesabı kullanır. Anahtarlar izleme.monthly_metric_values.metric_key.

export interface OzetMetrigi {
  anahtar: string;
  metrik: Metrik;
  /** Önceki ayın değeri kartta böyle yazılır. */
  bicim: (deger: number) => string;
}

const yuzde = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const ondalik = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

export const OZET_METRIKLERI: Record<OzetKartKodu, OzetMetrigi> = {
  katilim: {
    anahtar: "katilim_devam",
    metrik: { tur: "oran", iyiYon: "artis" },
    bicim: (d) => `%${yuzde.format(d)}`,
  },
  uretim: {
    anahtar: "uretim_orani",
    metrik: { tur: "oran", iyiYon: "artis" },
    bicim: (d) => `%${yuzde.format(d)}`,
  },
  gelisim: {
    anahtar: "gelisim_ortalama",
    // 1–5 puan; "oran" türü farkı "puan" birimiyle yazar (+0,3 puan).
    metrik: { tur: "oran", iyiYon: "artis" },
    bicim: (d) => `${ondalik.format(d)} / 5`,
  },
  destek: {
    anahtar: "destek_ilk_yanit",
    metrik: { tur: "sure", iyiYon: "azalis" },
    bicim: (d) => yanitSuresiMetni(d),
  },
  urun_hedefi: {
    anahtar: "urun_gerceklesen",
    metrik: { tur: "sayi", iyiYon: "artis" },
    bicim: (d) => `${d} ürün`,
  },
};

export interface MetrikGirdileri {
  katilim: KatilimOkumasi;
  uretim: UretimOkumasi;
  gelisim: GelisimOkumasi;
  destek: DestekOkumasi;
  /** Program döneminde gerçekleşen ürün sayısı; okunamadıysa null. */
  urunGerceklesen: number | null;
}

/** Ürün hedefi kartının gerçekleşen sayısı (E6-T10 sayımı). */
export function urunGerceklesenDegeri(
  hedef: HedefGerceklesenVerisi,
): number | null {
  return hedef.durum === "tamam" && hedef.bolum.durum !== "veri_yok"
    ? hedef.bolum.gerceklesen
    : null;
}

/** Kartların bugünkü değerleri; okunamayan ya da değeri olmayan kart null. */
export function metrikDegerleri(
  g: MetrikGirdileri,
): Record<OzetKartKodu, number | null> {
  const katilim =
    g.katilim.durum === "tamam"
      ? programDevami(
          g.katilim.squadlar.map((s) => s.id),
          g.katilim.uyelikler,
          g.katilim.devam,
        ).oran
      : null;

  const sayilar = uretimSayilari(g.uretim);
  const uretim =
    "planlanan" in sayilar
      ? oranHesapla(sayilar.tamamlanan, sayilar.planlanan)
      : null;

  const gelisim =
    g.gelisim.durum === "okundu" && g.gelisim.sonuc.durum === "tamam"
      ? (programGelisimOrtalamasi(g.gelisim.sonuc.satirlar)?.ortalama ?? null)
      : null;

  const destek =
    g.destek.durum === "tamam"
      ? talepYanitOzeti(g.destek.talepler).ortalamaYanitMs
      : null;

  return {
    katilim,
    uretim,
    gelisim,
    destek,
    urun_hedefi: g.urunGerceklesen,
  };
}
