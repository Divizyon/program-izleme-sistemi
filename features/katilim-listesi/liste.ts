import type { SprintAraligi } from "@/lib/aktif-sprint";
import {
  bireyselDevam,
  formatOran,
  type DevamKaydi,
  type Gun,
} from "@/lib/devam";

// Katılımcı devam listesi · T-21.1 (US-21)
//
// Seçilen ekipler ya da tüm program için her katılımcının adı, rolü ve ekibi ile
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
  /** Programın ortak sprintleri (ortak.sprints); Aktif Sprint kısayolu için (T-37.1). */
  sprintler: readonly SprintAraligi[];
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
 * Listenin satırları. ekipler boşsa tüm program; değilse yalnızca seçili
 * ekipler (ortak filtre, T-35.0/T-35.1). Ekibi olmayan katılımcı yalnızca tüm
 * programda görünür. Satırlar ekibe, sonra ada göre (Türkçe alfabe) sıralanır.
 */
export function katilimciListesi(
  girdi: ListeGirdisi,
  ekipler: readonly string[],
): ListeSatiri[] {
  return girdi.katilimcilar
    .filter(
      (k) =>
        k.aktif &&
        (ekipler.length === 0 || (k.ekip !== null && ekipler.includes(k.ekip))),
    )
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

/**
 * Ekip seçicisindeki ekipler: aktif katılımcısı olan ekipler, tekrarsız ve
 * sıralı. Ekibin kendi aktiflik alanı yok (ortak.squads); aktif katılımcısı
 * olmayan ekip listede görünmez (PO kararı, 7 Aralık 2026). Direktörlük
 * bütün aktif ekipleri görür; seçenekler role göre daraltılmaz.
 */
export function ekipSecenekleri(
  katilimcilar: readonly ListeKatilimcisi[],
): string[] {
  const ekipler = new Set<string>();
  for (const k of katilimcilar) {
    if (k.aktif && k.ekip !== null) ekipler.add(k.ekip);
  }
  return [...ekipler].sort(siralama.compare);
}
