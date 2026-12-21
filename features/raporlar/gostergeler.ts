import { formatOran } from "@/lib/devam";
import { gostergeMetni, type GostergeOkumasi } from "@/lib/rapor-kurallari";

import type { AySonuMetrigi } from "./karar-gostergeleri";

// Aylık gösterge listesi (E9-T02, US-9.1.2 AC-1…AC-5).
//
// Gösterge tanımları bu listeden okunur; ekran kodu tanımları bilmez. Yeni
// gösterge (E9-T03) için tanım buraya, değerin okunuşu gosterge-verisi.ts ·
// GOSTERGE_OKUYUCULARI'na eklenir; liste bileşeni değişmez.
// Değerler ilgili görünümün hesabından gelir; E9 yeniden hesaplamaz.

/** Kaynak görünümler; liste bu sırayla gruplanır. */
export const GOSTERGE_GRUPLARI = {
  katilim: "Katılım",
  uretim: "Üretim",
  gelisim: "Gelişim",
  program_ilerlemesi: "Program İlerlemesi",
} as const;

export type GostergeGrubu = keyof typeof GOSTERGE_GRUPLARI;

/** Göstergenin birimi ve ekrandaki adı; metin göstergesinin birimi yok. */
export const GOSTERGE_BIRIMLERI = {
  yuzde: "%",
  adet: "adet",
  metin: "",
} as const;

export type GostergeBirimi = keyof typeof GOSTERGE_BIRIMLERI;

export interface GostergeTanimi {
  kod: string;
  ad: string;
  grup: GostergeGrubu;
  birim: GostergeBirimi;
  /** E8'de önceki aya göre değişimi olan göstergenin ay sonu metriği. */
  degisim?: AySonuMetrigi;
}

/**
 * Aylık gösterge raporunun göstergeleri: devam oranı (E9-T02) ve karar
 * bekleyen göstergeler (E9-T03).
 */
export const AYLIK_GOSTERGELER = [
  {
    kod: "devam_orani",
    ad: "Devam oranı",
    grup: "katilim",
    birim: "yuzde",
    degisim: "katilim_devam",
  },
  {
    kod: "sprint_plan_uyumu",
    ad: "Sprint plan uyumu",
    grup: "uretim",
    birim: "yuzde",
  },
  {
    kod: "geride_kalan_ekip",
    ad: "Geride kalan ekip sayısı",
    grup: "uretim",
    birim: "adet",
  },
  {
    kod: "donem_sonucu",
    ad: "Dönem sonucu",
    grup: "gelisim",
    birim: "metin",
  },
  {
    kod: "talep_yanit_suresi",
    ad: "Talep yanıt süresi",
    grup: "program_ilerlemesi",
    birim: "metin",
    degisim: "destek_ilk_yanit",
  },
  {
    kod: "urun_hedefi",
    ad: "Ürün hedefi",
    grup: "program_ilerlemesi",
    birim: "metin",
    degisim: "urun_gerceklesen",
  },
] as const satisfies readonly GostergeTanimi[];

// Gösterge okumasının biçimi ve metni E9-T01'in ortak kurallarından (#258).
export type { GostergeOkumasi } from "@/lib/rapor-kurallari";

export const EN_AZ_BIR_GOSTERGE = "En az bir gösterge seçin";

/** Sayının ekrandaki yazısı birime göre: yüzde "%80,0", adet "1.200". */
export function sayiMetni(birim: GostergeBirimi, deger: number): string {
  return birim === "yuzde"
    ? formatOran(deger)
    : new Intl.NumberFormat("tr-TR").format(deger);
}

export interface ListeGostergesi {
  kod: string;
  ad: string;
  okuma: GostergeOkumasi;
  /** "%80,0", "12" ya da "Veri yok" */
  deger: string;
  /** "%", "adet"; metin göstergesinde boş */
  birim: string;
  /** Değerin nereden alındığı (ör. sprint adı); yoksa null. */
  aciklama: string | null;
  /** Önceki aya göre değişim; değişimi olmayan göstergede null. */
  degisim: string | null;
}

export interface GostergeGrubuModeli {
  grup: GostergeGrubu;
  ad: string;
  gostergeler: ListeGostergesi[];
}

/**
 * Listenin modeli: göstergeler kaynak görünüme göre, GOSTERGE_GRUPLARI
 * sırasıyla gruplanır; boş grup listeye girmez. Değeri okunmamış gösterge
 * "Veri yok" görünür.
 */
export function gostergeListesi(
  tanimlar: readonly GostergeTanimi[],
  okumalar: Readonly<Record<string, GostergeOkumasi | undefined>>,
): GostergeGrubuModeli[] {
  const gruplar: GostergeGrubuModeli[] = [];
  for (const [grup, ad] of Object.entries(GOSTERGE_GRUPLARI) as [
    GostergeGrubu,
    string,
  ][]) {
    const gostergeler = tanimlar
      .filter((t) => t.grup === grup)
      .map((t): ListeGostergesi => {
        const okuma: GostergeOkumasi = okumalar[t.kod] ?? { durum: "yok" };
        return {
          kod: t.kod,
          ad: t.ad,
          okuma,
          deger: gostergeMetni(okuma),
          birim: GOSTERGE_BIRIMLERI[t.birim],
          aciklama: (okuma.durum === "var" && okuma.aciklama) || null,
          degisim: (okuma.durum === "var" && okuma.degisim) || null,
        };
      });
    if (gostergeler.length > 0) gruplar.push({ grup, ad, gostergeler });
  }
  return gruplar;
}

/** Listedeki bütün göstergelerin kodu (ay seçilince hepsi seçili gelir). */
export function tumKodlar(gruplar: readonly GostergeGrubuModeli[]): string[] {
  return gruplar.flatMap((g) => g.gostergeler.map((x) => x.kod));
}

/** Bir kutunun işareti değişince yeni seçim. */
export function secimiDegistir(
  secili: ReadonlySet<string>,
  kod: string,
  isaretli: boolean,
): Set<string> {
  const yeni = new Set(secili);
  if (isaretli) yeni.add(kod);
  else yeni.delete(kod);
  return yeni;
}

/** "Dışarı al" en az bir gösterge seçiliyse etkindir. */
export function disariAlinabilir(secili: ReadonlySet<string>): boolean {
  return secili.size > 0;
}

/**
 * "Dışarı al"ın rapor içeriği (E9-T05 dosyası): yalnız seçili göstergeler,
 * liste sırasıyla. Veri gelmeyen göstergenin değeri boş gider; dosya onu
 * "Veri yok" yazar ve başta uyarır.
 */
export function aylikRaporIcerigi(
  ay: string,
  gruplar: readonly GostergeGrubuModeli[],
  secili: ReadonlySet<string>,
) {
  return {
    tur: "aylik" as const,
    ay,
    gostergeler: gruplar.flatMap((g) =>
      g.gostergeler
        .filter((x) => secili.has(x.kod))
        .map((x) => ({
          ad: x.ad,
          deger: x.okuma.durum === "var" ? x.okuma.deger : null,
          birim: x.birim,
          kaynak: g.ad,
          aciklama: x.aciklama ?? "",
          degisim: x.degisim ?? "",
        })),
    ),
  };
}
