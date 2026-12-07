import {
  bireyselDevam,
  formatOran,
  type DevamKaydi,
  type Gun,
} from "@/lib/devam";

// Katılımcı devam listesi · T-21.1 (US-21)
//
// Seçilen ekip ya da tüm program için her katılımcının adı, rolü ve ekibi ile
// Katıldığı Program Günü, Devamsız Olduğu Gün ve Devam Oranı. Oran ve gün
// sayıları ortak devam kuralından (lib/devam.ts, T-20.0) gelir; burada ayrıca
// hesaplanmaz.
//
//   Katıldığı + Devamsız = sayılan program günü (Kayıt eksik günler sayılmaz)
//   Pasif katılımcılar ve hiçbir katılımcıyla eşleşmemiş kayıtlar listede yok.

/** Listede gösterilecek katılımcı (Ortak Veri). */
export interface ListeKatilimcisi {
  id: string;
  /** Ad ve soyad. */
  ad: string;
  /** Katılımcının programdaki rolü, ör. "Üye". */
  rol: string;
  /** Bağlı olduğu ekip; ekibi yoksa null. */
  ekip: string | null;
  /** Pasif katılımcı listede ve hesaplarda yer almaz (T-20.0). */
  aktif: boolean;
}

export interface ListeGirdisi {
  katilimcilar: readonly ListeKatilimcisi[];
  programGunleri: readonly Gun[];
  basariliSenkronGunleri: ReadonlySet<Gun>;
  kayitlar: readonly DevamKaydi[];
  /** Hesabın yapıldığı gün (Türkiye saati). */
  bugun: Gun;
}

export interface ListeSatiri {
  id: string;
  ad: string;
  rol: string;
  ekip: string | null;
  katildigiGun: number;
  devamsizGun: number;
  kayitEksikGun: number;
  /** Katıldığı + Devamsız: oranın paydası. */
  sayilanGun: number;
  /** 0–100; sayılan gün yoksa null. */
  oran: number | null;
  /** Ekranda gösterilen oran: "%77,8" ya da "—". */
  oranMetni: string;
}

const siralama = new Intl.Collator("tr", { sensitivity: "base" });

function ekibeGore(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1; // ekibi olmayanlar sonda
  if (b === null) return -1;
  return siralama.compare(a, b);
}

/**
 * Listenin satırları. ekip null ise tüm program; değilse yalnızca o ekip.
 * Satırlar ekibe, sonra ada göre (Türkçe alfabe) sıralanır.
 */
export function katilimciListesi(
  girdi: ListeGirdisi,
  ekip: string | null,
): ListeSatiri[] {
  return girdi.katilimcilar
    .filter((k) => k.aktif && (ekip === null || k.ekip === ekip))
    .map((k) => {
      const devam = bireyselDevam(k.id, girdi);
      return {
        id: k.id,
        ad: k.ad,
        rol: k.rol,
        ekip: k.ekip,
        katildigiGun: devam.katildi,
        devamsizGun: devam.katilmadi,
        kayitEksikGun: devam.kayitEksik,
        sayilanGun: devam.payda,
        oran: devam.oran,
        oranMetni: formatOran(devam.oran),
      };
    })
    .sort((a, b) => ekibeGore(a.ekip, b.ekip) || siralama.compare(a.ad, b.ad));
}

/** Ekip seçicisindeki ekipler: aktif katılımcıların ekipleri, tekrarsız ve sıralı. */
export function ekipSecenekleri(
  katilimcilar: readonly ListeKatilimcisi[],
): string[] {
  const ekipler = new Set<string>();
  for (const k of katilimcilar) {
    if (k.aktif && k.ekip !== null) ekipler.add(k.ekip);
  }
  return [...ekipler].sort(siralama.compare);
}

/**
 * Adresteki ?ekip= değerini çözer. Boş, birden çok ya da listede olmayan bir
 * değer "tüm program" (null) sayılır.
 */
export function seciliEkip(
  deger: string | string[] | undefined,
  secenekler: readonly string[],
): string | null {
  if (typeof deger !== "string") return null;
  return secenekler.includes(deger) ? deger : null;
}
