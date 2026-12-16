import { formatOran } from "@/lib/devam";
import { VERI_YOK } from "@/lib/kaynak-uyarisi";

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

/** Göstergenin birimi ve ekrandaki adı. */
export const GOSTERGE_BIRIMLERI = {
  yuzde: "%",
  adet: "adet",
} as const;

export type GostergeBirimi = keyof typeof GOSTERGE_BIRIMLERI;

export interface GostergeTanimi {
  kod: string;
  ad: string;
  grup: GostergeGrubu;
  birim: GostergeBirimi;
}

/** Aylık gösterge raporunun göstergeleri. İlki devam oranı (E9-T02). */
export const AYLIK_GOSTERGELER = [
  {
    kod: "devam_orani",
    ad: "Devam oranı",
    grup: "katilim",
    birim: "yuzde",
  },
] as const satisfies readonly GostergeTanimi[];

/**
 * Bir göstergenin seçilen aydaki değeri. Kaynaktan veri gelmezse "Veri yok"
 * (E9-T01'in ortak kuralı: boş bırakılmaz, 0 yazılmaz).
 */
export type GostergeDegeri =
  { durum: "deger"; deger: number } | { durum: "veri_yok" };

/** Ortak "Veri yok" metni (E4-T07, lib/kaynak-uyarisi.ts). */
export const VERI_YOK_METNI = VERI_YOK;

export const EN_AZ_BIR_GOSTERGE = "En az bir gösterge seçin";

/** Değerin ekrandaki yazısı; birim ayrıca yazılır. */
export function degerMetni(birim: GostergeBirimi, d: GostergeDegeri): string {
  if (d.durum === "veri_yok") return VERI_YOK_METNI;
  if (birim === "yuzde") return formatOran(d.deger);
  return new Intl.NumberFormat("tr-TR").format(d.deger);
}

export interface ListeGostergesi {
  kod: string;
  ad: string;
  /** "%80,0", "12" ya da "Veri yok" */
  deger: string;
  /** "%", "adet" */
  birim: string;
  veriYok: boolean;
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
  degerler: Readonly<Record<string, GostergeDegeri | undefined>>,
): GostergeGrubuModeli[] {
  const gruplar: GostergeGrubuModeli[] = [];
  for (const [grup, ad] of Object.entries(GOSTERGE_GRUPLARI) as [
    GostergeGrubu,
    string,
  ][]) {
    const gostergeler = tanimlar
      .filter((t) => t.grup === grup)
      .map((t): ListeGostergesi => {
        const d = degerler[t.kod] ?? { durum: "veri_yok" };
        return {
          kod: t.kod,
          ad: t.ad,
          deger: degerMetni(t.birim, d),
          birim: GOSTERGE_BIRIMLERI[t.birim],
          veriYok: d.durum === "veri_yok",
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
