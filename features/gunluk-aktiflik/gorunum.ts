import type { Gun } from "@/lib/devam";
import {
  ekipGunOranlari,
  gunlukOranlar,
  type OranGirdisi,
  type OranGunu,
  ortalamaOran,
} from "@/lib/gunluk-aktiflik-orani";
import {
  type AdresParametreleri,
  type OrtakFiltre,
  ortakFiltreyiOku,
} from "@/lib/ortak-filtre";

// Günlük aktiflik ekranının görünümü (E4-T01). Saf: veri.ts okur, burası
// adresteki seçimleri çözer ve ekranın göstereceği satırları kurar. Oran
// hesabı lib/gunluk-aktiflik-orani.ts'tedir; burada yeniden yazılmaz.
//
// Adres:
//   ?ekip=<ad>&ekip=…        ortak filtre; seçilince göstergeler o ekiplere daralır
//   ?baslangic=…&bitis=…     ortak filtre; varsayılan Tüm Program (başından bugüne)
//   ?gun=YYYY-AA-GG          ekip tablosunun günü; varsayılan son gerçekleşmiş program günü
//   ?karsilastir=<ad>&…      grafikte program geneliyle karşılaştırılan ekipler (birden çok)

export interface Ekip {
  id: string;
  ad: string;
}

export interface GorunumGirdisi extends OranGirdisi {
  ekipler: readonly Ekip[];
}

export const GUN_PARAMETRESI = "gun";
export const KARSILASTIR_PARAMETRESI = "karsilastir";

export interface EkipSatiri {
  ad: string;
  uyeSayisi: number;
  kisiSayisi: number;
  oran: number | null;
  /** Seçilen tarih aralığında gün başına ortalama oran. */
  ortalama: number | null;
}

export interface GrafikSerisi {
  ad: string;
  /** Gerçekleşmiş program günleri; oranı olmayan gün null. */
  noktalar: { gun: Gun; oran: number | null }[];
}

export interface Gorunum {
  filtre: OrtakFiltre;
  /** Ekip seçicinin seçenekleri (ad, Türkçe alfabe). */
  ekipAdlari: string[];
  /** Programın bütün günleri (tarih seçicinin sınırı). */
  programGunleri: Gun[];
  /** Program günleri tablosu (aralıktaki günler; gelecek günler boş). */
  gunler: OranGunu[];
  /** Gün seçicinin seçenekleri: gerçekleşmiş program günleri, yeniden eskiye. */
  gunSecenekleri: Gun[];
  seciliGun: Gun | null;
  ekipSatirlari: EkipSatiri[];
  /** Ortalamanın aralığı (gösterim için). */
  aralik: { baslangic: Gun; bitis: Gun } | null;
  /** Grafikte program geneliyle karşılaştırılan ekipler, ekip sırasıyla. */
  karsilastirilanlar: string[];
  grafik: GrafikSerisi[];
}

const siralayici = new Intl.Collator("tr", { sensitivity: "base" });

function tek(deger: string | string[] | undefined): string | undefined {
  return Array.isArray(deger) ? deger[0] : deger;
}

export function gorunumuKur(
  girdi: GorunumGirdisi,
  parametreler: AdresParametreleri,
): Gorunum {
  const ekipler = [...girdi.ekipler].sort((a, b) =>
    siralayici.compare(a.ad, b.ad),
  );
  const ekipAdlari = ekipler.map((e) => e.ad);
  const adaGore = new Map(ekipler.map((e) => [e.ad, e]));
  const filtre = ortakFiltreyiOku(parametreler, { ekipler: ekipAdlari });

  const seciliEkipler = filtre.ekipler.length
    ? new Set(filtre.ekipler.map((ad) => adaGore.get(ad)!.id))
    : null;

  const programGunleri = [...new Set(girdi.programGunleri)].sort();
  const gerceklesmis = programGunleri.filter((g) => g <= girdi.bugun);
  const aralik =
    filtre.tarih.tur === "aralik"
      ? { baslangic: filtre.tarih.baslangic, bitis: filtre.tarih.bitis }
      : gerceklesmis.length
        ? { baslangic: gerceklesmis[0], bitis: girdi.bugun }
        : null;
  const araliktaMi = (gun: Gun) =>
    filtre.tarih.tur === "tum-program" ||
    (aralik !== null && gun >= aralik.baslangic && gun <= aralik.bitis);

  const gunler = gunlukOranlar(girdi, seciliEkipler).filter((g) =>
    araliktaMi(g.gun),
  );

  const gunSecenekleri = [...gerceklesmis].reverse();
  const istenen = tek(parametreler[GUN_PARAMETRESI]);
  const seciliGun =
    istenen && gerceklesmis.includes(istenen)
      ? istenen
      : (gunSecenekleri[0] ?? null);

  const gorunenEkipler = seciliEkipler
    ? ekipler.filter((e) => seciliEkipler.has(e.id))
    : ekipler;
  const ekipSatirlari: EkipSatiri[] =
    seciliGun === null
      ? []
      : ekipGunOranlari(
          girdi,
          gorunenEkipler.map((e) => e.id),
          seciliGun,
        ).map((o, i) => ({
          ad: gorunenEkipler[i].ad,
          uyeSayisi: o.uyeSayisi,
          kisiSayisi: o.kisiSayisi,
          oran: o.oran,
          ortalama: aralik
            ? ortalamaOran(
                gunlukOranlar(girdi, new Set([o.ekipId])),
                aralik.baslangic,
                aralik.bitis,
              )
            : null,
        }));

  // Birden çok ekip karşılaştırılabilir (deneme/ui-ux, 16 Aralık; görev
  // "program geneli ve bir ekip" diyor, PO'ya soruldu). Bilinmeyen ad yok
  // sayılır; adreste hiç ekip yoksa ve tek ekip seçiliyse o ekip.
  const istenenKarsilastirma = new Set(
    ([] as string[]).concat(parametreler[KARSILASTIR_PARAMETRESI] ?? []),
  );
  const istenenler = ekipAdlari.filter((ad) => istenenKarsilastirma.has(ad));
  const karsilastirilanlar =
    istenenler.length > 0
      ? istenenler
      : filtre.ekipler.length === 1
        ? [filtre.ekipler[0]]
        : [];

  const seri = (ad: string, oranlar: OranGunu[]): GrafikSerisi => ({
    ad,
    noktalar: oranlar
      .filter((g) => !g.gelecek && araliktaMi(g.gun))
      .map((g) => ({ gun: g.gun, oran: g.oran })),
  });
  const grafik = [seri("Program geneli", gunlukOranlar(girdi))];
  for (const ad of karsilastirilanlar) {
    grafik.push(seri(ad, gunlukOranlar(girdi, new Set([adaGore.get(ad)!.id]))));
  }

  return {
    filtre,
    ekipAdlari,
    programGunleri,
    gunler,
    gunSecenekleri,
    seciliGun,
    ekipSatirlari,
    aralik,
    karsilastirilanlar,
    grafik,
  };
}
