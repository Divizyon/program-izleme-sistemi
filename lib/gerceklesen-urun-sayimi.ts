import { istanbulGunu, type Gun } from "@/lib/devam";
import {
  MENTOR_ROLU,
  uyelikGecerli,
  type EkipUyeligi,
} from "@/lib/ekip-devam-girdisi";
import {
  sayimaGirenUrunler,
  type MarketplaceUrunu,
} from "@/lib/marketplace-urunleri";
import type { ProgramKapsami } from "@/lib/program-secimi";
import {
  OLGUNLUK_SEVIYELERI,
  olgunlukKodu,
  urunSprinti,
  type OlgunlukSeviyesi,
} from "@/lib/urun-kurallari";

// Gerçekleşen ürün sayımı · E6-T10, sayım kısmı (F6.4 AC-02, AC-04)
//
// Gerçekleşen: ilk yayın tarihi program dönemine düşen, yayımlanmış ürünlerin
// adedi. Hedef–gerçekleşen (E6-T11) bu fonksiyonu ekranda kullanır. Kuralın
// yazılı hali docs/kurallar/gerceklesen-urun-sayimi.md'de.
//
// Saf mantıktır: veritabanı ve ekran yok, yeni okuma yok. Ürünler Epic 1'in
// Marketplace okumasından gelir (lib/marketplace-urunleri.ts); ürün, sprint ve
// olgunluk kuralı Epic 4'le aynıdır (lib/urun-kurallari.ts). Epic 6 yeni bir
// ürün kuralı tanımlamaz. Ekip dağılımı (PO kararı, Sıla Ergezen, 13 Aralık)
// ekipDagilimi()'nde; üyelikler parametre olarak gelir, okuma yapılmaz. Kenar
// durumlar PO kararıyla (Ayşegül, 13 Aralık): tarihsiz ürün sayılmaz ama
// "Yayın tarihi eksik" diye listelenir; ekibi bilinemeyen ürün sayılır,
// "Ekibi belirlenemeyen" grubuna yazılır.

/** Ekranda gösterilecek grup ve uyarı adları (E6-T11 kullanır). */
export const GERCEKLESEN_METINLERI = {
  bireysel: "Bireysel",
  birdenFazlaEkip: "Birden fazla ekip",
  ekibiBelirlenemeyen: "Ekibi belirlenemeyen",
  yayinTarihiEksik: "Yayın tarihi eksik",
} as const;

/** Sayımın girdisi: okuma modelinin sayım için gereken alanları. */
export type SayimUrunu = Pick<
  MarketplaceUrunu,
  | "id"
  | "durum"
  | "ilkYayinTarihi"
  | "gecmisDonem"
  | "olgunluk"
  | "sprintEslesme"
  | "sprintId"
  | "kaynak"
  | "uyeKimlikleri"
>;

/** Program dönemi: bitişik iterasyon zincirinin ilk ve son günü (dahil). */
export type SayimDonemi = Pick<ProgramKapsami, "baslangic" | "bitis">;

export interface SayilanUrun {
  id: string;
  /** İlk yayın günü (Türkiye saati). */
  ilkYayinGunu: Gun;
  /** Ürün kaynağı (sprint_case · team_project · partner_project); ekip dağılımı için. */
  kaynak: string | null;
  /** Ortak katılımcı listesiyle eşleşmiş üyeler (kişi düzeyi); ekip dağılımı için. */
  uyeKimlikleri: readonly string[];
}

export interface GerceklesenUrunSayimi {
  /** Gerçekleşen: dönemde ilk kez yayımlanmış ürün adedi. */
  toplam: number;
  /** Sayılan ürünler, ilk yayın gününe göre (ardından kimliğe göre) sıralı. */
  urunler: readonly SayilanUrun[];
  /** Ortak sprintle eşleşen ürünlerin sprint bazında sayısı; sprint kimliğine göre sıralı. */
  sprintBazinda: readonly { sprintId: string; sayi: number }[];
  /** Sprint case olup sprinti boş ya da ortak listede olmayan ürün ("Eşleşmedi"). */
  sprintEslesmeyen: number;
  /** Kaynağı Sprint case olmayan, sprinti boş ürün. */
  sprintsiz: number;
  /** Dört seviyenin her biri için sayı, sözlük sırasıyla. */
  olgunlukBazinda: readonly {
    kod: OlgunlukSeviyesi;
    ad: string;
    sayi: number;
  }[];
  /** Olgunluğu boş ya da bilinmeyen ürün ("Belirtilmemiş"). */
  olgunluksuz: number;
  /**
   * Yayımlanmış ya da arşivlenmiş, geçmiş dönem olmayan ama ilk yayın tarihi
   * boş (ya da okunamayan) ürünlerin kimlikleri, sıralı. Dönem belirlenemediği
   * için sayılmaz; listede "Yayın tarihi eksik" diye ayrıca gösterilir ki
   * Marketplace tarafında düzeltilebilsin (PO, Ayşegül, 13 Aralık).
   */
  tarihsizUrunler: readonly string[];
}

/** Yayımlanmış sayılan durumlar: yayımlanmış ve arşivlenmiş (arşiv sayımda kalır). */
const SAYILAN_DURUMLAR: ReadonlySet<string> = new Set([
  "published",
  "archived",
]);

function yayinGunu(u: SayimUrunu): Gun | null {
  if (!u.ilkYayinTarihi) return null;
  try {
    return istanbulGunu(new Date(u.ilkYayinTarihi));
  } catch {
    return null;
  }
}

/**
 * Dönemdeki gerçekleşen ürünleri sayar.
 *
 * 1. Yalnızca yayımlanmış ve arşivlenmiş ürünler girer; taslak ve inceleme
 *    bekleyen girmez. Görünüm zaten yalnızca bu ikisini verir, süzme savunmadır.
 * 2. Geçmiş dönem ürünü girmez (Marketplace'in is_past_period'u,
 *    sayimaGirenUrunler); yeniden hesaplanmaz.
 * 3. Aynı ürün kimliği bir kez sayılır; birden çok satır varsa en erken ilk
 *    yayın tarihi esas alınır (yeniden yayımlama tarihi değiştirmez).
 * 4. İlk yayın tarihi Türkiye gününe çevrilir ve dönemin başlangıç ve bitiş
 *    günleri dahil karşılaştırılır. Tarihi boş ürün sayılmaz; tarihsizUrunler'de
 *    "Yayın tarihi eksik" olarak döner.
 * 5. Olgunluk sayıma girip girmemeyi etkilemez: Beta da, Durduruldu da sayılır.
 *    Ürün sahibi ve sahiplik devri kullanılmaz.
 */
export function gerceklesenUrunSayimi(
  urunler: readonly SayimUrunu[],
  donem: SayimDonemi,
): GerceklesenUrunSayimi {
  const adaylar = sayimaGirenUrunler(
    urunler.filter((u) => SAYILAN_DURUMLAR.has(u.durum)),
  );

  // Ürün başına tek satır: en erken ilk yayın tarihi (tarihsiz satır, tarihlisini ezmez).
  const tekil = new Map<string, { urun: SayimUrunu; gun: Gun | null }>();
  for (const u of adaylar) {
    const gun = yayinGunu(u);
    const onceki = tekil.get(u.id);
    if (
      !onceki ||
      (gun !== null && (onceki.gun === null || gun < onceki.gun))
    ) {
      tekil.set(u.id, { urun: u, gun });
    }
  }

  const sayilanlar: { urun: SayimUrunu; gun: Gun }[] = [];
  const tarihsizUrunler: string[] = [];
  for (const { urun, gun } of tekil.values()) {
    if (gun === null) tarihsizUrunler.push(urun.id);
    else if (gun >= donem.baslangic && gun <= donem.bitis)
      sayilanlar.push({ urun, gun });
  }
  sayilanlar.sort(
    (a, b) => a.gun.localeCompare(b.gun) || a.urun.id.localeCompare(b.urun.id),
  );

  const sprintSayilari = new Map<string, number>();
  let sprintEslesmeyen = 0;
  let sprintsiz = 0;
  const olgunlukSayilari = new Map<OlgunlukSeviyesi, number>();
  let olgunluksuz = 0;

  for (const { urun } of sayilanlar) {
    const sprint = urunSprinti(urun);
    if (sprint.durum === "eslesti")
      sprintSayilari.set(sprint.id, (sprintSayilari.get(sprint.id) ?? 0) + 1);
    else if (sprint.durum === "eslesmedi") sprintEslesmeyen++;
    else sprintsiz++;

    const kod = olgunlukKodu(urun.olgunluk);
    if (kod === null) olgunluksuz++;
    else olgunlukSayilari.set(kod, (olgunlukSayilari.get(kod) ?? 0) + 1);
  }

  return {
    toplam: sayilanlar.length,
    urunler: sayilanlar.map(({ urun, gun }) => ({
      id: urun.id,
      ilkYayinGunu: gun,
      kaynak: urun.kaynak,
      uyeKimlikleri: urun.uyeKimlikleri,
    })),
    sprintBazinda: [...sprintSayilari]
      .map(([sprintId, sayi]) => ({ sprintId, sayi }))
      .sort((a, b) => Number(a.sprintId) - Number(b.sprintId)),
    sprintEslesmeyen,
    sprintsiz,
    olgunlukBazinda: OLGUNLUK_SEVIYELERI.map((s) => ({
      kod: s.kod,
      ad: s.ad,
      sayi: olgunlukSayilari.get(s.kod) ?? 0,
    })),
    olgunluksuz,
    tarihsizUrunler: tarihsizUrunler.sort((a, b) => a.localeCompare(b)),
  };
}

/* ------------------------------------------------------------ Ekip dağılımı */

/** Ekip ürünü sayılan kaynak (PO, 13 Aralık): Sprint case. */
export const EKIP_URUNU_KAYNAGI = "sprint_case";

/** Bireysel sayılan kaynaklar (PO, 13 Aralık): Ekip projesi ve Partner projesi. */
export const BIREYSEL_KAYNAKLAR: ReadonlySet<string> = new Set([
  "team_project",
  "partner_project",
]);

export interface EkipDagilimi {
  /** Ekip ürünü olup üyeleri tek bir güncel ekipte olanlar; ekip kimliğine (ortak.squads.id) göre sıralı. */
  ekipBazinda: readonly { ekipId: number; sayi: number }[];
  /** Ekip projesi ve Partner projesi: hiçbir ekibe yazılmaz, "Bireysel" görünür. */
  bireysel: number;
  /** Ekip ürünü olup üyeleri farklı güncel ekiplerde olanlar: "Birden fazla ekip". */
  birdenFazlaEkip: number;
  /**
   * "Ekibi belirlenemeyen" (PO, Ayşegül, 13 Aralık). Sayıma girer, hiçbir ekibe
   * ya da Bireysel'e yazılmaz:
   *  - Sprint case ürünü, ortak listede eşleşmiş üyesi yok;
   *  - Sprint case ürünü, eşleşmiş üyelerinin hiçbirinin güncel ekibi yok;
   *  - kaynağı boş ya da bilinmeyen ürün (kaynağı bilinmediği için bireysel denemez).
   */
  ekibiBelirlenemeyen: number;
}

/**
 * Sayılan ürünlerin ekip dağılımı. Bir ürün yalnızca bir yerde sayılır; gruplar
 * (ekipler + bireysel + birdenFazlaEkip + ekibiBelirlenemeyen) toplamı sayılan
 * ürün sayısına eşittir.
 *
 * - Kaynağı Sprint case olan ürün ekip ürünüdür. Ekip projesi ve Partner
 *   projesi bireysel sayılır ve hiçbir ekibe yazılmaz.
 * - Ekip ürünü, eşleşmiş üyelerinin bugünkü ekibine yazılır (ürünün sahibi ya
 *   da yayın anındaki ekip değil). Üyeler ekip değiştirirse ürün yeni ekibe
 *   geçer. Üyeler farklı ekiplerdeyse "birdenFazlaEkip".
 * - Eşleşmiş üyesi olmayan ya da hiçbir üyesinin güncel ekibi olmayan Sprint
 *   case ürünü ve kaynağı boş ya da bilinmeyen ürün "ekibiBelirlenemeyen".
 * - Güncel üyelik: left_on boş ya da bugünden sonra (uyelikGecerli); mentor
 *   rolü ekip üyesi sayılmaz (ekipKatilimcilari ile aynı kural). Üyelikler
 *   parametredir; okuma yapılmaz.
 * - Bir ürünün bazı üyelerinin güncel ekibi varsa ürün onların ekibine
 *   yazılır; güncel ekibi olmayan üye ekip sayısını etkilemez.
 */
/** Bir ürünün ekip durumu (ekipDagilimi ve ürün kartı aynı kuralı kullanır). */
export type UrunEkibi =
  | { tur: "ekip"; ekipId: number }
  | { tur: "bireysel" }
  | { tur: "birdenFazlaEkip" }
  | { tur: "ekibiBelirlenemeyen" };

/** Kişi başına güncel ekipler (mentor sayılmaz, üyelik bugün geçerli). */
export function guncelEkipler(
  uyelikler: readonly EkipUyeligi[],
  bugun: Gun,
): ReadonlyMap<string, ReadonlySet<number>> {
  const harita = new Map<string, Set<number>>();
  for (const u of uyelikler) {
    if (u.member_role === MENTOR_ROLU || !uyelikGecerli(u, bugun)) continue;
    let ekipler = harita.get(u.user_id);
    if (!ekipler) harita.set(u.user_id, (ekipler = new Set()));
    ekipler.add(u.squad_id);
  }
  return harita;
}

/** Ürünün ekibi; kural ekipDagilimi'nin açıklamasında. */
export function urunEkibi(
  urun: Pick<SayilanUrun, "kaynak" | "uyeKimlikleri">,
  ekipleri: ReadonlyMap<string, ReadonlySet<number>>,
): UrunEkibi {
  if (urun.kaynak !== null && BIREYSEL_KAYNAKLAR.has(urun.kaynak)) {
    return { tur: "bireysel" };
  }
  if (urun.kaynak !== EKIP_URUNU_KAYNAGI) return { tur: "ekibiBelirlenemeyen" };
  const ekipler = new Set<number>();
  for (const uye of urun.uyeKimlikleri) {
    for (const ekip of ekipleri.get(uye) ?? []) ekipler.add(ekip);
  }
  if (ekipler.size === 0) return { tur: "ekibiBelirlenemeyen" };
  if (ekipler.size > 1) return { tur: "birdenFazlaEkip" };
  const [ekipId] = ekipler;
  return { tur: "ekip", ekipId };
}

export function ekipDagilimi(
  sayilanlar: readonly Pick<SayilanUrun, "kaynak" | "uyeKimlikleri">[],
  uyelikler: readonly EkipUyeligi[],
  bugun: Gun,
): EkipDagilimi {
  const ekipleri = guncelEkipler(uyelikler, bugun);
  const ekipSayilari = new Map<number, number>();
  let bireysel = 0;
  let birdenFazlaEkip = 0;
  let ekibiBelirlenemeyen = 0;

  for (const urun of sayilanlar) {
    const e = urunEkibi(urun, ekipleri);
    if (e.tur === "bireysel") bireysel++;
    else if (e.tur === "birdenFazlaEkip") birdenFazlaEkip++;
    else if (e.tur === "ekibiBelirlenemeyen") ekibiBelirlenemeyen++;
    else ekipSayilari.set(e.ekipId, (ekipSayilari.get(e.ekipId) ?? 0) + 1);
  }

  return {
    ekipBazinda: [...ekipSayilari]
      .map(([ekipId, sayi]) => ({ ekipId, sayi }))
      .sort((a, b) => a.ekipId - b.ekipId),
    bireysel,
    birdenFazlaEkip,
    ekibiBelirlenemeyen,
  };
}
