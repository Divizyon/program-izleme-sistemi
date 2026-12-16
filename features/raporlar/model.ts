import type { Ay } from "@/lib/aylik-degisim";
import type { Gun } from "@/lib/devam";
import {
  AY_SECIN,
  type BaslangicNotu,
  type DevamNotu,
  type RaporAyi,
  ayAdi,
  ayDevamNotu,
  baslangicNotu,
  raporAylari,
  seciliAy,
} from "@/lib/rapor-kurallari";

// Raporlar ekranının modeli (E9-T01): ay seçicinin seçenekleri, seçilen ay ve
// seçilen ayın notları. Göstergeler (E9-T02), sprint özeti (E9-T04) ve arşiv
// kendi işleriyle bu bölümleri doldurur.

export const BOLUMLER = [
  { kod: "aylik", baslik: "Aylık gösterge raporu" },
  { kod: "sprint", baslik: "Sprint özeti" },
  { kod: "arsiv", baslik: "Rapor arşivi" },
] as const;

export type BolumKodu = (typeof BOLUMLER)[number]["kod"];

export interface RaporlarGirdisi {
  veriBaslangici: Gun | null;
  veriTarihi: Date | null;
  simdi: Date;
  /** Adresteki ?ay= */
  ayParametresi: string | string[] | undefined;
}

export interface SecenekModeli {
  deger: Ay;
  /** "Kasım 2026 · Bu ay için veri yok" */
  etiket: string;
  devreDisi: boolean;
}

export type AylikModel =
  | { tur: "ay-secilmedi"; metin: string }
  | {
      tur: "ay-secildi";
      ay: Ay;
      ad: string;
      devam: DevamNotu | null;
      baslangic: BaslangicNotu | null;
    };

export interface RaporlarModeli {
  secenekler: SecenekModeli[];
  /** Seçilebilen ay yoksa ay seçici yalnız notu gösterir. */
  secilebilirAyVar: boolean;
  seciliAy: Ay | null;
  aylik: AylikModel;
}

function secenek(a: RaporAyi): SecenekModeli {
  return {
    deger: a.ay,
    etiket: a.not ? `${a.ad} · ${a.not}` : a.ad,
    devreDisi: !a.secilebilir,
  };
}

export function raporlarModeli(g: RaporlarGirdisi): RaporlarModeli {
  const aylar = raporAylari({
    veriBaslangici: g.veriBaslangici,
    simdi: g.simdi,
  });
  const ay = seciliAy(g.ayParametresi, aylar);
  return {
    secenekler: aylar.map(secenek),
    secilebilirAyVar: aylar.some((a) => a.secilebilir),
    seciliAy: ay,
    aylik:
      ay === null
        ? { tur: "ay-secilmedi", metin: AY_SECIN }
        : {
            tur: "ay-secildi",
            ay,
            ad: ayAdi(ay),
            devam: ayDevamNotu(ay, g.simdi, g.veriTarihi),
            baslangic: baslangicNotu(ay, g.veriBaslangici, g.simdi),
          },
  };
}
