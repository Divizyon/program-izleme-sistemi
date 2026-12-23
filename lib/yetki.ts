// Ortak rol ve ekran yetkileri · T-21.0
//
// US-21, 22, 23, 27, 30, 31 ve 46 "kim neyi görür" sorusunu buradan cevaplar;
// kuralın yazılı hali docs/kurallar/rol-ve-ekran-yetkileri.md'de.
//
// Özet (Ortak Kararlar, PO kararı 5 Aralık 2026):
//   Uygulamada tek rol var: Direktörlük (`direktor`). Programı yürüten ekip
//   de Direktörlük sayılır; program ekibi, mentor ve katılımcı rolü yoktur.
//   Kural 2 · Program İzleme'ye yalnızca Direktörlük girer.
//   Kural 5 · Kişiye ait veri Direktörlüğe açılır; her erişim kayda geçer.
//   Kural 6 (Direktörlük yalnızca toplu sonucu görür) kaldırıldı.
//   Yetkisiz erişim 403 döner.
//
// Bu dosya yalnızca kararı verir; rolü okumaz. Rol, sunucuda getClaims() ile
// bulunan kullanıcı için ortak.user_roles'tan (izleme uygulaması) okunur ve
// buraya verilir: lib/oturum.ts. Rol anahtarı divizyon-veri'deki izleme rol
// kataloğuyla aynıdır (`direktor`, T-21.2).
// Asıl veri koruması RLS'tedir; buradaki kontrol ekranın hiç render edilmemesini
// ve servisin 403 dönmesini sağlar.

/** Program İzleme'nin tanıdığı roller. Diğer her değer "rol yok" sayılır. */
export const ROLLER = ["direktor"] as const;
export type Rol = (typeof ROLLER)[number];

/**
 * Oturumdaki kullanıcı: getClaims() ile bulunan kimlik ve izleme rolü.
 * Oturum yoksa null. Rolü olmayan kullanıcıda rol null'dır.
 */
export type Oturum = { kullaniciId: string; rol: Rol | null } | null;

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
  // Direktörlük özeti (E8-T01, IZL-US8.1.1): dönem üst bilgisi ve beş kart
  // alanı; kişi adı, e-posta, bireysel puan ya da kişi bazlı kayıt yok.
  // (`direktorluk_ozeti` US-23'ün toplu katılım ekranıdır; bu ondan ayrıdır.)
  // Selçuk, 20 Ara: açılış panosu (/) artık Direktörlük Özeti; eski /ozet
  // (aylık özet kartları) /'e yönlenir, kodu duruyor.
  ozet: {
    story: "IZL-US8.1.1",
    ad: "Direktörlük Özeti",
    veri: "toplu",
    adres: "/",
  },
  // Raporlar (E9-T01, US-9.1.1): aylık rapor ve rapor arşivi; toplu, kişi adı ve kişi düzeyi sonuç yok (US-9.1.3,
  // US-9.2.2).
  raporlar: {
    story: "US-9.1.1",
    ad: "Raporlar",
    veri: "toplu",
    adres: "/raporlar",
  },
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
  // Katılımcılar › Katılımcı listesi V1 (z8r3fedvdk): kişi adları ve
  // oranları; her açılış erişim kaydına girer (lib/erisim-kaydi.ts).
  katilimci_tum_listesi: {
    story: "Katılımcı listesi V1 (z8r3fedvdk)",
    ad: "Katılımcı listesi",
    veri: "bireysel",
    adres: "/katilim/liste",
  },
  katilimci_detayi: {
    story: "US-22",
    ad: "Katılımcının etkinlik detayı",
    veri: "bireysel",
    adres: "/katilim/katilimcilar/[id]",
  },
  direktorluk_ozeti: {
    story: "US-23",
    ad: "Program geneli ve squad bazlı toplu oranlar",
    veri: "toplu",
    adres: "/katilim/toplu",
  },
  // Günlük aktifliği (E4-T01): gün ve ekip başına kayıt bırakan sayısı ve
  // oran; kişi ve kayıt içeriği yok.
  gunluk_aktiflik: {
    story: "US-1",
    ad: "Günlük aktifliği",
    veri: "toplu",
    adres: "/katilim/gunluk",
  },
  // Talepler (E4-T03 · US-5): Günlük aktifliği'nin menüdeki alt sekmesi;
  // talep sayıları ve yanıt süresi, kişi yok.
  gunluk_talepler: {
    story: "US-5",
    ad: "Talepler",
    veri: "toplu",
    adres: "/katilim/gunluk/talepler",
  },
  // Talep ve Destek V2 (tuval, 20 Aralık): Öneri ve Destek talep sayıları,
  // haftalık gelen / yanıtlanan; talep içeriği ve sahibi yok.
  talep_destek: {
    story: "Talep ve Destek V2",
    ad: "Talep ve Destek",
    veri: "toplu",
    adres: "/talep-destek",
  },
  // İçeriği henüz belli olmayan programlar (CU-z8r3feekud): boş sayfa, veri yok.
  yeni_medya_programi: {
    story: "CU-z8r3feekud",
    ad: "Yeni Medya Programı",
    veri: "toplu",
    adres: "/yeni-medya",
  },
  animasyon_programi: {
    story: "CU-z8r3feekud",
    ad: "Animasyon Programı",
    veri: "toplu",
    adres: "/animasyon",
  },
  // Kritik eşik ekranı (T-25.1): tek bir eşik değeri; kişi yok.
  kritik_esik: {
    story: "US-25",
    ad: "Kritik eşik",
    veri: "toplu",
    adres: "/katilim/kritik-esik",
  },
  haftalik_grafik: {
    story: "US-30",
    ad: "Haftalık ortalama devam grafiği",
    veri: "toplu",
    adres: "/katilim/haftalik",
  },
  // Ekiplerin haftalık devam karşılaştırması (T-32.1): ekip adı ve haftalık
  // ekip oranı; kişi yok.
  ekip_haftalik_karsilastirma: {
    story: "US-32",
    ad: "Ekiplerin haftalık devam karşılaştırması",
    veri: "toplu",
    adres: "/katilim/haftalik/ekipler",
  },
  // Etkinlikler (T10.2): etkinlik adı, türü, planlanan zamanı ve durumu;
  // kişi yok. Kayıt ve katılım sayıları T10.3 ile gelir (yine toplu).
  etkinlikler: {
    story: "US-10.1",
    ad: "Etkinlikler",
    veri: "toplu",
    adres: "/etkinlikler",
  },
  // Üretim görünümü ürün listesi ve olgunluk dağılımı (E4-T04): ürünün ekip
  // üyelerinin adları görünür, bu yüzden bireysel.
  uretim_urunleri: {
    story: "US-6",
    ad: "Ürün listesi ve olgunluk dağılımı",
    veri: "bireysel",
    adres: "/uretim",
  },
  // Ürün detayı ve olgunluk geçmişi (E4-T06): ürün adı, güncel seviye ve
  // seviye geçişleri; kişi (ekip üyesi, değişikliği yapan) gösterilmez.
  urun_detayi: {
    story: "US-9",
    ad: "Ürün detayı ve olgunluk geçmişi",
    veri: "toplu",
    adres: "/uretim/[id]",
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
  // Ekiplerin adı, aktif sprinti, bitiş tarihi ve ilerlemesi; kişi yok.
  ekip_listesi: {
    story: "US-46",
    ad: "Ekip listesi ve aktif sprintleri",
    veri: "toplu",
    adres: "/program",
  },
  // Program İlerlemesi (E6-T01, F6.1): aktif ekipler ve ekip başına katılım,
  // üretim, gelişim değerleri; kişi yok.
  program_ilerlemesi: {
    story: "F6.1",
    ad: "Program İlerlemesi",
    veri: "toplu",
    adres: "/program/ilerleme",
  },
  // Ekip detayında üyelerin 360 puanları (E6-T04, F6.1 AC-05): üye adları,
  // rol bazlı puan ve seviye; kişi düzeyi, yalnızca Direktörlük. Erişim kaydı
  // 360° sonuçlarıyla aynı ekran değeriyle yazılır ("degerlendirme_360").
  ekip_360_detayi: {
    story: "F6.1",
    ad: "Ekip detayı: üyelerin 360° puanları",
    veri: "bireysel",
    adres: "/program/ilerleme/ekip/[id]",
  },
  // Bekleyen işler listesi (T-55.1): bir ekibin açık kartları; kişi yok.
  // Menüde Ekipler'in alt başlığı (deneme/ui-ux); yetkisi Ekipler'le aynı
  // (toplu veri, sayfa ekipListesiErisimi ile kontrol edilir).
  bekleyen_isler: {
    story: "US-55",
    ad: "Bekleyen işler",
    veri: "toplu",
    adres: "/program/bekleyen",
  },
  // Tamamlanan işler listesi (T-54.1, US-54): US kimliği, başlık ve son
  // CLOSED tarihi; sorumlu kişi saklanmaz.
  tamamlanan_isler: {
    story: "US-54",
    ad: "Tamamlanan işler",
    veri: "toplu",
    adres: "/program/tamamlanan",
  },
  // Sprint başlangıç planı ve teslim durumu (T-41.2 · T-42.1): kart adları ve
  // ekipler; kişi yok.
  baslangic_plani: {
    story: "US-41",
    ad: "Sprint başlangıç planı ve teslimler",
    veri: "toplu",
    adres: "/program/plan",
  },
  // Sprint plan / gerçekleşme özeti (T-40.1): aktif sprintlerde proje başına
  // planlanan ve tamamlanan epic sayıları, kart adları; kişi yok.
  plan_ozeti: {
    story: "US-40",
    ad: "Sprint plan / gerçekleşme özeti",
    veri: "toplu",
    adres: "/program/ozet",
  },
  // İlk ve güncel plan (T-44.1): plan ve gerçekleşmenin alt sekmesi; kartların
  // sprint başındaki ve bugünkü teslim tarihi, kart adları ve ekipler; kişi yok.
  ilk_guncel_plan: {
    story: "US-44",
    ad: "İlk ve güncel plan",
    veri: "toplu",
    adres: "/program/ozet/plan-degisimi",
  },
  // Kapanmış sprint sonucu (T-45.2): plan ile kapanış karşılaştırması, kart
  // adları ve ekipler; kişi yok.
  kapanis_sonucu: {
    story: "US-45",
    ad: "Kapanmış sprint sonucu",
    veri: "toplu",
    adres: "/program/kapanis",
  },
  // Program Raporu: seçilen sprintin raporu. Raporlar'dan Yazılım Programı'na
  // taşındı (Sıla Aktaş, 23 Aralık); kişi yok.
  program_raporu: {
    story: "US-9.2.1",
    ad: "Program Raporu",
    veri: "toplu",
    adres: "/program/rapor",
  },
  // Ürün hedefi (E6-T09): dönemin hedef ürün adedi ve değişiklik geçmişi
  // (değiştiren Direktörlük üyesinin adı); katılımcı verisi yok.
  urun_hedefi: {
    story: "F6.4",
    ad: "Ürün hedefi",
    veri: "toplu",
    adres: "/program/urun-hedefi",
  },
  // Kişi adı içerebilen kayıt özeti gösterilmez (kişisel veri, PO onayı yok);
  // ekranda kaynak ve kaynak kaydının kimliği var, kişisel veri yok. Bu yüzden
  // erişim kaydı (Kural 5) uygulanmaz (Selçuk, 6 Aralık; T-17.2).
  eslesmeyen_kayitlar: {
    story: "US-17",
    ad: "Eşleşmeyen Kayıtlar",
    veri: "toplu",
    adres: "/eslesmeyen-kayitlar",
  },
  // Kaynak durumu (T-12.3): dört kaynağın import_log'daki son güncellemesi ve
  // sonucu; kişi yok.
  kaynak_durumu: {
    story: "US-12",
    ad: "Kaynak Durumu",
    veri: "toplu",
    adres: "/kaynak-durumu",
  },
  // 360° sonuçları pizle_360_* görünümlerinden okunur (T-3.3). Kişi düzeyi
  // seviyeler ve kimin kimi değerlendirdiği gösterildiği için bireysel; kişi
  // düzeyi veri ayrıca kisiselVeriyiGorebilir ve izinle süzülür.
  degerlendirme_360: {
    story: "US-3",
    ad: "360° değerlendirme sonuçları",
    veri: "bireysel",
    adres: "/degerlendirme",
  },
  // Erişim kayıtları (E5-T09, US-5.5.3): kişi düzeyindeki sonuçları kimin, ne
  // zaman görüntülediği. Görüntüleyen ve görüntülenen kişi adları göründüğü
  // için bireysel; yalnızca Direktörlük (tüm Direktörlük kullanıcıları) görür.
  erisim_kayitlari: {
    story: "US-5.5.3",
    ad: "Erişim Kayıtları",
    veri: "bireysel",
    adres: "/erisim-kayitlari",
  },
  // Uyarılar (E7-T04): tür, konu türü, ekip, açıklama, değer ve eşik.
  // Katılımcı uyarısında kişinin adı görünür (PO Sıla Ergezen, 15 Aralık);
  // bireysel. Anahtar, erişim kaydındaki screen değeriyle aynı ('uyarilar').
  uyarilar: {
    story: "E7 · Uyarıların listelenmesi",
    ad: "Uyarılar",
    veri: "bireysel",
    adres: "/uyarilar",
  },
  // Uyarı ayarları (E7-T06): türlerin aç / kapat durumu ve eşikler; kişi yok.
  // 22 Aralık'ta Uyarılar'dan ayrıldı, Ayarlar'dan açılır.
  uyari_ayarlari: {
    story: "E7 · Uyarı ayarları",
    ad: "Uyarı Ayarları",
    veri: "toplu",
    adres: "/uyari-ayarlari",
  },
  // "İlerleme yok" eşikleri (E5-T06, US-5.4.8): yetkinlik başına eşik; kişi yok.
  ilerleme_esikleri: {
    story: "US-5.4.8",
    ad: "İlerleme yok eşikleri",
    veri: "toplu",
    adres: "/degerlendirme/esikler",
  },
} as const satisfies Record<string, EkranTanimi>;

export type Ekran = keyof typeof EKRANLAR;

/** Kural 2: Program İzleme'ye girebilen roller. */
const GIRIS_ROLLERI: ReadonlySet<Rol> = new Set(["direktor"]);

/** Hangi rol hangi veri türünü görür (Kural 5). */
const VERI_YETKISI: Record<VeriTuru, ReadonlySet<Rol>> = {
  toplu: new Set(["direktor"]),
  bireysel: new Set(["direktor"]),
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

/** Bu rol bu ekranı görebilir mi? Önce giriş (Kural 2), sonra veri türü (Kural 5). */
export function ekraniGorebilir(rol: Rol | null, ekran: Ekran): boolean {
  if (!programIzlemeyeGirebilir(rol)) return false;
  return VERI_YETKISI[EKRANLAR[ekran].veri].has(rol as Rol);
}

/**
 * Kural 5: Katılımcıların kişisel verisini görebilir mi?
 * Direktörlük bütün katılımcıları görür; rolü olmayan kimseyi göremez.
 * Erişimin kayda geçmesi çağıranın işidir (ör. features/katilimci-detayi).
 */
export function kisiselVeriyiGorebilir(rol: Rol | null): boolean {
  return rol === "direktor";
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
 * Rolü olmayan kullanıcı, var olmayan bir adreste bile 403 alır; böylece hangi ekranların var olduğunu öğrenemez.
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

/** ortak.user_roles'tan gelen, izleme uygulamasına ait bir rol ataması. */
export interface IzlemeRolSatiri {
  /** ortak.roles.key */
  anahtar: string;
  /** Süresi yoksa null. */
  bitis: string | null;
}

/**
 * Kullanıcının izleme rol atamalarından geçerli rolü seçer. Süresi dolmuş ya
 * da tanınmayan rol sayılmaz; hiçbiri geçerli değilse null.
 */
export function izlemeRolunuSec(
  satirlar: readonly IzlemeRolSatiri[],
  simdi: Date,
): Rol | null {
  for (const { anahtar, bitis } of satirlar) {
    if (bitis !== null && new Date(bitis) <= simdi) continue;
    const rol = rolCoz(anahtar);
    if (rol !== null) return rol;
  }
  return null;
}
