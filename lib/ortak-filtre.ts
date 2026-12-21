import type { Gun } from "./devam";
import {
  type Durum,
  KRITIK_FILTRESI_VARSAYILAN,
  kritikFiltresiUygula,
} from "./kritik-filtresi";

// Ortak filtre davranışı · T-35.0 (US-35)
//
// Ekip, tarih, devam filtresi ve sıralama tek yerde tutulur; sayfadaki bütün
// kart, tablo ve grafikler bu tek durumdan beslenir. US-28, 29 ve 35–39 bunu
// kullanır. Kuralın yazılı hali docs/kurallar/ortak-filtre.md'de.
//
// Durumun tek kaynağı sayfa adresidir (?ekip=…&baslangic=…&devam=kritik…).
// Sayfa adresi bir kez ortakFiltreyiOku() ile çözer ve aynı sonucu bütün
// bileşenlere verir; filtre değişince adres değişir, sayfa yeniden render
// edilir ve bütün bileşenler aynı anda güncellenir. Bileşenler kendi filtre
// durumunu tutmaz. İstisna sıralamadır (T-0.16): tarayıcıda yapılır, adres
// replaceState ile güncellenir; istemci bileşenleri onu sorgudakiSiralama ile
// okur (components/useGuncelFiltre.ts).
//
// Varsayılanlar (ilk açılış, adreste filtre yok):
//   Ekip = Tümü · Tarih = Tüm Program · Devam filtresi = Kapalı · Sıralama = yok
//   (sıralama yoksa her ekran kendi varsayılan sırasını kullanır).

/** Adresteki parametre adları. */
export const FILTRE_PARAMETRELERI = {
  ekip: "ekip",
  baslangic: "baslangic",
  bitis: "bitis",
  devam: "devam",
  sirala: "sirala",
  yon: "yon",
} as const;

/** Devam filtresi açıkken adreste yazan değer: ?devam=kritik */
const DEVAM_ACIK = "kritik";

export type SiralamaYonu = "artan" | "azalan";

export type TarihFiltresi =
  { tur: "tum-program" } | { tur: "aralik"; baslangic: Gun; bitis: Gun };

export interface Siralama<A extends string = string> {
  alan: A;
  yon: SiralamaYonu;
}

export interface OrtakFiltre<A extends string = string> {
  /** Seçili ekipler; boş liste "Tümü" demektir. Tekrarsız ve sıralı. */
  ekipler: readonly string[];
  tarih: TarihFiltresi;
  /** "Yalnızca Kritik Durumdakileri Göster" (T-28.1) açık mı. */
  devamFiltresi: boolean;
  /** null: ekranın kendi varsayılan sırası. */
  siralama: Siralama<A> | null;
}

export const ORTAK_FILTRE_VARSAYILAN: OrtakFiltre<never> = Object.freeze({
  ekipler: Object.freeze([]) as readonly string[],
  tarih: Object.freeze({ tur: "tum-program" }) as TarihFiltresi,
  devamFiltresi: KRITIK_FILTRESI_VARSAYILAN,
  siralama: null,
});

/** Ekranın kabul ettiği seçenekler; listede olmayan değerler yok sayılır. */
export interface FiltreSecenekleri<A extends string = string> {
  /** Seçilebilir ekip anahtarları. */
  ekipler: readonly string[];
  /** Sıralanabilir alanlar; boşsa sıralama parametresi yok sayılır. */
  siralamaAlanlari?: readonly A[];
}

/** Next.js searchParams değerinin biçimi. */
export type AdresParametreleri = Record<string, string | string[] | undefined>;

const GUN_BICIMI = /^\d{4}-\d{2}-\d{2}$/;
const siralayici = new Intl.Collator("tr", { sensitivity: "base" });

function liste(deger: string | string[] | undefined): string[] {
  if (deger === undefined) return [];
  return typeof deger === "string" ? [deger] : deger;
}

function tek(deger: string | string[] | undefined): string | undefined {
  return typeof deger === "string" ? deger : undefined;
}

/** "YYYY-AA-GG" biçiminde ve takvimde var olan bir gün mü? */
export function gecerliGun(deger: string | undefined): deger is Gun {
  if (deger === undefined || !GUN_BICIMI.test(deger)) return false;
  const tarih = new Date(`${deger}T00:00:00Z`);
  return (
    !Number.isNaN(tarih.getTime()) && tarih.toISOString().slice(0, 10) === deger
  );
}

/**
 * Adresteki filtreyi çözer. Geçersiz, eksik ya da seçeneklerde olmayan her
 * değer o filtrenin varsayılanına düşer; diğer filtreler etkilenmez.
 *
 *   ekip:      ?ekip=A&ekip=B (tekrarlanabilir); bilinmeyenler atılır.
 *              Hiç geçerli ekip kalmazsa ya da bütün ekipler seçiliyse Tümü.
 *   tarih:     ?baslangic=…&bitis=… ikisi de geçerli gün ve baslangic ≤ bitis
 *              ise aralık; değilse Tüm Program.
 *   devam:     ?devam=kritik ise açık; değilse kapalı.
 *   sıralama:  ?sirala=<alan>&yon=artan|azalan; yon yoksa artan.
 */
export function ortakFiltreyiOku<A extends string>(
  parametreler: AdresParametreleri,
  secenekler: FiltreSecenekleri<A>,
): OrtakFiltre<A> {
  const P = FILTRE_PARAMETRELERI;

  const bilinen = new Set(secenekler.ekipler);
  const secili = [...new Set(liste(parametreler[P.ekip]))]
    .filter((e) => bilinen.has(e))
    .sort(siralayici.compare);
  const ekipler = secili.length === bilinen.size ? [] : secili;

  const baslangic = tek(parametreler[P.baslangic]);
  const bitis = tek(parametreler[P.bitis]);
  const tarih: TarihFiltresi =
    gecerliGun(baslangic) && gecerliGun(bitis) && baslangic <= bitis
      ? { tur: "aralik", baslangic, bitis }
      : { tur: "tum-program" };

  const devamFiltresi = tek(parametreler[P.devam]) === DEVAM_ACIK;

  const siralama = siralamayiCoz(
    tek(parametreler[P.sirala]),
    tek(parametreler[P.yon]),
    secenekler.siralamaAlanlari ?? [],
  );

  return { ekipler, tarih, devamFiltresi, siralama };
}

function siralamayiCoz<A extends string>(
  alan: string | undefined,
  yon: string | undefined,
  alanlar: readonly A[],
): Siralama<A> | null {
  return alan !== undefined && alanlar.includes(alan as A)
    ? { alan: alan as A, yon: yon === "azalan" ? "azalan" : "artan" }
    : null;
}

/**
 * Tarayıcıdaki adres sorgusundan yalnızca sıralamayı çözer; kural
 * ortakFiltreyiOku ile aynıdır. Sıralama tarayıcıda değiştiğinde (T-0.16)
 * adres window.history.replaceState ile güncellenir, sunucu yeniden render
 * etmez; istemci bileşenleri güncel sıralamayı buradan okur.
 */
export function sorgudakiSiralama<A extends string>(
  sorgu: Pick<URLSearchParams, "get">,
  alanlar: readonly A[],
): Siralama<A> | null {
  const P = FILTRE_PARAMETRELERI;
  return siralamayiCoz(
    sorgu.get(P.sirala) ?? undefined,
    sorgu.get(P.yon) ?? undefined,
    alanlar,
  );
}

/**
 * Filtreyi adres sorgusuna çevirir (başında "?" olmadan). Varsayılan değerler
 * yazılmaz: ilk açılıştaki filtre boş sorgu verir. ortakFiltreyiOku ile
 * gidiş-dönüş aynı filtreyi verir.
 */
export function ortakFiltreSorgusu(filtre: OrtakFiltre): string {
  const P = FILTRE_PARAMETRELERI;
  const sorgu = new URLSearchParams();
  for (const e of filtre.ekipler) sorgu.append(P.ekip, e);
  if (filtre.tarih.tur === "aralik") {
    sorgu.set(P.baslangic, filtre.tarih.baslangic);
    sorgu.set(P.bitis, filtre.tarih.bitis);
  }
  if (filtre.devamFiltresi) sorgu.set(P.devam, DEVAM_ACIK);
  if (filtre.siralama) {
    sorgu.set(P.sirala, filtre.siralama.alan);
    if (filtre.siralama.yon === "azalan") sorgu.set(P.yon, "azalan");
  }
  return sorgu.toString();
}

/** Tek bir filtreyi değiştirir, diğerlerini korur. Girdiyi değiştirmez. */
export function filtreyiDegistir<A extends string>(
  filtre: OrtakFiltre<A>,
  degisiklik: Partial<OrtakFiltre<A>>,
): OrtakFiltre<A> {
  return { ...filtre, ...degisiklik };
}

/** Filtre ilk açılıştaki hâlinde mi (bütün filtreler varsayılan)? */
export function varsayilanMi(filtre: OrtakFiltre): boolean {
  return ortakFiltreSorgusu(filtre) === "";
}

/** Ekip Tümü ise her ekip, değilse yalnızca seçili ekipler geçer. */
export function ekipSeciliMi(
  filtre: OrtakFiltre,
  ekip: string | null,
): boolean {
  if (filtre.ekipler.length === 0) return true;
  return ekip !== null && filtre.ekipler.includes(ekip);
}

/** Gün tarih filtresinin içinde mi (aralığın iki ucu dahil)? */
export function tarihAraligindaMi(filtre: OrtakFiltre, gun: Gun): boolean {
  if (filtre.tarih.tur === "tum-program") return true;
  return filtre.tarih.baslangic <= gun && gun <= filtre.tarih.bitis;
}

/**
 * Program günlerini tarih filtresine göre süzer. Devam hesabına (lib/devam.ts)
 * bu günler verilir; böylece oranlar seçili aralığa göre hesaplanır.
 */
export function programGunleriniSuz(
  filtre: OrtakFiltre,
  gunler: readonly Gun[],
): Gun[] {
  return gunler.filter((g) => tarihAraligindaMi(filtre, g));
}

type SiralamaDegeri = string | number | null;

/** Bir ekranın satırlarından filtrenin ihtiyaç duyduğu değerleri okuyanlar. */
export interface SatirOkuyuculari<T, A extends string> {
  ekip: (satir: T) => string | null;
  /** Devam filtresi için; verilmezse devam filtresi bu satırlara uygulanmaz. */
  durum?: (satir: T) => Durum | null;
  /** Sıralanabilir her alan için satırdan değer okuyan fonksiyon. */
  siralama?: Partial<Record<A, (satir: T) => SiralamaDegeri>>;
}

function karsilastir(a: SiralamaDegeri, b: SiralamaDegeri): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return siralayici.compare(String(a), String(b));
}

/**
 * Ekip, devam filtresi ve sıralamayı satırlara uygular. Tarih filtresi
 * satırlara değil hesaplamanın girdisine uygulanır (programGunleriniSuz).
 *
 * Kurallar:
 *   - Satırlar değiştirilmez; filtre yalnızca gösterimi daraltır.
 *   - Devam filtresi açıkken Kritik ve Sınırda kalır (lib/kritik-filtresi.ts).
 *   - Sıralama kararlıdır; değeri olmayan (null) satırlar yön ne olursa olsun
 *     sonda kalır. Sıralama yoksa satırların gelen sırası korunur.
 */
export function ortakFiltreyiUygula<T, A extends string>(
  satirlar: readonly T[],
  filtre: OrtakFiltre<A>,
  okuyucular: SatirOkuyuculari<T, A>,
): T[] {
  let sonuc = satirlar.filter((s) => ekipSeciliMi(filtre, okuyucular.ekip(s)));

  const durum = okuyucular.durum;
  if (filtre.devamFiltresi && durum) {
    sonuc = kritikFiltresiUygula(
      sonuc.map((satir) => ({ satir, durum: durum(satir) })),
      true,
    ).satirlar.map((x) => x.satir);
  }

  const siralama = filtre.siralama;
  const deger = siralama ? okuyucular.siralama?.[siralama.alan] : undefined;
  if (siralama && deger) {
    const carpan = siralama.yon === "azalan" ? -1 : 1;
    sonuc = sonuc
      .map((satir, sira) => ({ satir, sira, d: deger(satir) }))
      .sort((x, y) => {
        if (x.d === null || y.d === null) {
          if (x.d === y.d) return x.sira - y.sira;
          return x.d === null ? 1 : -1;
        }
        return carpan * karsilastir(x.d, y.d) || x.sira - y.sira;
      })
      .map((x) => x.satir);
  }

  return sonuc;
}
