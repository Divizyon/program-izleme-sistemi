// Ortak rol ve ekran yetkileri · T-21.0
//
// US-21, 22, 23, 27, 30 ve 31 "kim neyi görür" sorusunu buradan cevaplar;
// kuralın yazılı hali docs/kurallar/rol-ve-ekran-yetkileri.md'de.
//
// Özet (Ortak Kararlar):
//   Kural 2 · Program İzleme'ye yalnızca program ekibi ve Direktörlük girer.
//   Kural 5 · Kişiye ait veri yalnızca program ekibine ve ilgili mentora açılır.
//   Kural 6 · Direktörlük yalnızca toplu sonucu görür.
//   Bireysel ekranlara yetkisiz erişim 403 döner.
//
// Bu dosya yalnızca kararı verir; rolü okumaz. Rol, sunucuda getUser() ile
// bulunan kullanıcının users.kullanici_rol satırından okunur ve buraya verilir.
// Asıl veri koruması RLS'tedir; buradaki kontrol ekranın hiç render edilmemesini
// ve servisin 403 dönmesini sağlar.

/** Program İzleme'nin tanıdığı roller. Diğer her değer "rol yok" sayılır. */
export const ROLLER = ["program_ekibi", "direktorluk", "mentor"] as const;
export type Rol = (typeof ROLLER)[number];

/** Ekranın gösterdiği verinin türü. */
export type VeriTuru = "toplu" | "bireysel";

export interface EkranTanimi {
  /** Ekranı kullanan story. */
  story: string;
  ad: string;
  veri: VeriTuru;
  /** Ekranın adresi; [id] bir parametredir. */
  adres: string;
}

/**
 * Program İzleme ekranları. Toplu ekranlar kişi adı, kişi bazlı sayı ya da
 * kişi bazlı uyarı içermez; içeren her ekran "bireysel"dir.
 */
export const EKRANLAR = {
  ekip_ozeti: {
    story: "US-20",
    ad: "Ekip özet tablosu",
    veri: "toplu",
    adres: "/katilim",
  },
  katilimci_listesi: {
    story: "US-21",
    ad: "Katılımcı devam listesi",
    veri: "bireysel",
    adres: "/katilim/katilimcilar",
  },
  katilimci_detayi: {
    story: "US-22",
    ad: "Katılımcının program günü detayı",
    veri: "bireysel",
    adres: "/katilim/katilimcilar/[id]",
  },
  direktorluk_ozeti: {
    story: "US-23",
    ad: "Program geneli ve squad bazlı toplu oranlar",
    veri: "toplu",
    adres: "/katilim/toplu",
  },
  kritik_devamsizlik: {
    story: "US-27",
    ad: "Kritik devamsız katılımcılar",
    veri: "bireysel",
    adres: "/katilim/kritik",
  },
  haftalik_grafik: {
    story: "US-30",
    ad: "Haftalık ortalama devam grafiği",
    veri: "toplu",
    adres: "/katilim/haftalik",
  },
  ekip_haftalik_degisim: {
    story: "US-31",
    ad: "Ekiplerin haftalık değişimi",
    veri: "toplu",
    adres: "/katilim/degisim",
  },
  katilimci_haftalik_degisim: {
    story: "US-31",
    ad: "Katılımcıların haftalık değişimi",
    veri: "bireysel",
    adres: "/katilim/degisim/katilimcilar",
  },
  // Kişiye ait katılım kaydı girildiği için bireysel; yalnızca program ekibi
  // yükleyebilir (AC-01.7).
  csv_yukleme: {
    story: "US-1",
    ad: "CSV ile toplu katılım yükleme",
    veri: "bireysel",
    adres: "/katilim/csv-yukleme",
  },
} as const satisfies Record<string, EkranTanimi>;

export type Ekran = keyof typeof EKRANLAR;

/** Kural 2: Program İzleme'ye girebilen roller. */
const GIRIS_ROLLERI: ReadonlySet<Rol> = new Set([
  "program_ekibi",
  "direktorluk",
]);

/** Hangi rol hangi veri türünü görür (Kural 5 ve 6). */
const VERI_YETKISI: Record<VeriTuru, ReadonlySet<Rol>> = {
  toplu: new Set(["program_ekibi", "direktorluk"]),
  bireysel: new Set(["program_ekibi"]),
};

/**
 * Veritabanından gelen değeri role çevirir. Boş, bilinmeyen ya da büyük/küçük
 * harfi farklı yazılmış değer rol sayılmaz: yetki, şüphede kapalı kalır.
 */
export function rolCoz(deger: string | null | undefined): Rol | null {
  return (ROLLER as readonly string[]).includes(deger ?? "")
    ? (deger as Rol)
    : null;
}

/** Kural 2: Bu rol Program İzleme'yi açabilir mi? */
export function programIzlemeyeGirebilir(rol: Rol | null): boolean {
  return rol !== null && GIRIS_ROLLERI.has(rol);
}

/** Bu rol bu ekranı görebilir mi? Önce giriş (Kural 2), sonra veri türü (Kural 5, 6). */
export function ekraniGorebilir(rol: Rol | null, ekran: Ekran): boolean {
  if (!programIzlemeyeGirebilir(rol)) return false;
  return VERI_YETKISI[EKRANLAR[ekran].veri].has(rol as Rol);
}

export interface KisiselVeriBaglami {
  /** Verisi istenen katılımcı. */
  katilimciId: string;
  /** Rol mentor ise mentorun bağlı olduğu katılımcılar (users verisinden). */
  menteeIdleri?: ReadonlySet<string>;
}

/**
 * Kural 5: Bir katılımcının kişisel verisini görebilir mi?
 * Program ekibi herkesi görür; mentor yalnızca kendi mentee'sini;
 * Direktörlük ve diğer roller hiç kimseyi.
 *
 * Not: Kural 2 gereği mentor bugün Program İzleme'ye giremez; bu fonksiyon
 * kişisel veriyi paylaşan başka bir yüzey (ör. ileride mentor ekranı) için
 * kuralın tek kaynağı olsun diye mentoru da cevaplar.
 */
export function kisiselVeriyiGorebilir(
  rol: Rol | null,
  baglam: KisiselVeriBaglami,
): boolean {
  if (rol === "program_ekibi") return true;
  if (rol === "mentor")
    return baglam.menteeIdleri?.has(baglam.katilimciId) ?? false;
  return false;
}

/** Erişim sonucu; servis bu kodla döner. */
export type ErisimDurumu = 200 | 401 | 403 | 404;

const adresDesenleri: ReadonlyArray<{ ekran: Ekran; desen: RegExp }> = (
  Object.entries(EKRANLAR) as [Ekran, EkranTanimi][]
).map(([ekran, { adres }]) => ({
  ekran,
  desen: new RegExp(`^${adres.replace(/\[[^\]]+\]/g, "[^/]+")}/?$`),
}));

/** Adresin hangi ekrana ait olduğunu bulur; Program İzleme ekranı değilse null. */
export function ekranBul(adres: string): Ekran | null {
  const yol = adres.split(/[?#]/)[0] ?? "";
  return adresDesenleri.find(({ desen }) => desen.test(yol))?.ekran ?? null;
}

/**
 * Bir adrese yapılan isteğin sonucu:
 *   401 · oturum yok (giriş ekranına yönlendirilir)
 *   403 · oturum var ama rolü bu ekrana yetmiyor ("403 Yetkisiz Erişim")
 *   404 · bilinen bir Program İzleme ekranı değil
 *   200 · izin var
 *
 * Rolü olmayan ya da Program İzleme'ye giremeyen kullanıcı, var olmayan bir
 * adreste bile 403 alır; böylece hangi ekranların var olduğunu öğrenemez.
 */
export function erisimDurumu(
  oturum: { rol: Rol | null } | null,
  adres: string,
): ErisimDurumu {
  if (oturum === null) return 401;
  if (!programIzlemeyeGirebilir(oturum.rol)) return 403;
  const ekran = ekranBul(adres);
  if (ekran === null) return 404;
  return ekraniGorebilir(oturum.rol, ekran) ? 200 : 403;
}
