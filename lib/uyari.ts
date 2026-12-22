// Uyarı kaydı · E7-T01 (AC-01.1–01.5, 01.8, 01.9, 04.1, 04.3, 04.4)
//
// Saf çekirdek; veritabanı yok. Uyarılar sayfası açılınca ya da "Yenile"ye
// basılınca Epic 7, açık türlerin kural fonksiyonlarını çağırır
// (`uyarilariHesapla`); sonucu kayıtlı uyarılarla karşılaştırır
// (`uyarilariUzlastir`):
//   - yeni durum → uyarı açılır (ilk görülme = hesaplama zamanı),
//   - süren durum → açık uyarının değeri, eşiği ve açıklaması güncellenir,
//   - artık dönmeyen durum → uyarı kapanır (kapanma = hesaplama zamanı).
// Aynı tür ve konu için tek açık uyarı olur. Kapanan uyarı silinmez; durum
// yeniden oluşursa yeni uyarı açılır. Elle kapatma yoktur. Devre dışı
// katılımcı için uyarı açılmaz, açık olanı kapanır.
//
// Kuralın kendisi (ne zaman uyarı gerekir, açıklama metni) her epicin kendi
// fonksiyonundadır; Epic 7 kuralı yeniden yazmaz. Uyarıya konu olan veri
// (devam oranı, puan, kart durumu) burada tutulmaz.
//
// Veritabanı: divizyon-veri#259 (izleme.alerts, alert_types, alert_runs;
// docs/izleme/uyari-bicimi.md). PO kararları (14 Aralık): kuralı hata veren
// türün açık uyarılarına dokunulmaz; tür kapatılınca açık uyarıları o an
// kapanır (type_disabled), bunu veritabanı tetikleyicisi yapar.

/**
 * Uyarı türleri ve ilk kurulumdaki aç/kapat durumu (AC-06.1, US sheet
 * EPİC-7 · US-6; Sıla Ergezen, 14 Aralık). Kural fonksiyonları bu kodları
 * kullanır; ayar kaydı (E7-T06) bu değerlerle kurulur.
 */
export const UYARI_TURLERI = [
  { kod: "ekip_kritik", ad: "Ekip kritik", ilkKurulumAcik: true },
  { kod: "kritik_devamsizlik", ad: "Kritik devamsızlık", ilkKurulumAcik: true },
  { kod: "surekli_dusus", ad: "Sürekli düşüş", ilkKurulumAcik: true },
  { kod: "ekip_geride", ad: "Ekip geride", ilkKurulumAcik: true },
  { kod: "ilerleme_yok", ad: "İlerleme yok", ilkKurulumAcik: true },
  { kod: "geriledi", ad: "Geriledi", ilkKurulumAcik: true },
  {
    kod: "talep_yanit_bekliyor",
    ad: "Talep yanıt bekliyor",
    ilkKurulumAcik: true,
  },
  {
    kod: "dusuk_katilimli_etkinlik",
    ad: "Düşük katılımlı etkinlik",
    ilkKurulumAcik: true,
  },
  {
    kod: "uretim_verisi_eksik",
    ad: "Üretim verisi eksik",
    ilkKurulumAcik: false,
  },
  {
    // divizyon-veri#259 (alert_types.key) ve E7-T03 ile aynı kod.
    kod: "donemlik_ilerleme_yok",
    ad: "Birden fazla dönem ilerleme yok",
    ilkKurulumAcik: false,
  },
  { kod: "ekip_dikkat", ad: "Ekip dikkat", ilkKurulumAcik: false },
  {
    kod: "urun_hedefi_gerisinde",
    ad: "Ürün hedefinin gerisinde",
    ilkKurulumAcik: false,
  },
] as const;

export type UyariTuru = (typeof UYARI_TURLERI)[number]["kod"];

/**
 * "Kaynağa git"in açtığı ekran, uyarının içeriğine göre (CU-z8r3feekud).
 * Kayıttaki yol kullanılmaz: ekranlar taşındığı için eski yollar yanlış ya da
 * boş sayfa açıyordu. "Ekip dikkat" birden çok nedenden açılır (aşağıda).
 */
const TUR_HEDEFLERI: Readonly<
  Record<Exclude<UyariTuru, "ekip_dikkat">, string>
> = {
  // Ekibin devamı, kritik eşik ve haftalık gidiş: Ekip Özeti.
  ekip_kritik: "/katilim",
  surekli_dusus: "/katilim",
  // Kişinin devamı: Katılımcı listesi.
  kritik_devamsizlik: "/katilim/liste",
  // Geride kalan ekipler: Program İlerlemesi.
  ekip_geride: "/program/ilerleme",
  // Yetkinlik değişimi: Değerlendirme sonuçları.
  ilerleme_yok: "/degerlendirme",
  geriledi: "/degerlendirme",
  donemlik_ilerleme_yok: "/degerlendirme",
  // İlk yanıtı olmayan talepler: Talep ve Destek.
  talep_yanit_bekliyor: "/talep-destek",
  dusuk_katilimli_etkinlik: "/etkinlikler",
  uretim_verisi_eksik: "/uretim",
  urun_hedefi_gerisinde: "/program/urun-hedefi",
};

/**
 * "Ekip dikkat"in açıklaması nedenleri sırayla yazar (lib/dikkat-isaretleri.ts,
 * ör. "Katılım: Kritik, Üretim: Geride"); ilk nedenin ekranı açılır.
 */
const EKIP_DIKKAT_HEDEFLERI = [
  ["Katılım:", "/katilim"],
  ["Üretim:", "/program/ilerleme"],
  ["Gelişim:", "/degerlendirme"],
] as const;

/** Katılımcı listesinde kartı açılacak kişi (/katilim/liste?kisi=). */
export const KISI_PARAMETRESI = "kisi";

/**
 * Uyarının açacağı ekran; bilinmeyen tür ya da nedende kayıttaki yol. Konusu
 * biliniyorsa katılımcı listesi o kişinin kartıyla açılır.
 */
export function uyariHedefi(u: {
  tur: string;
  aciklama: string;
  baglanti: string;
  konu?: UyariKonusu;
}): string {
  if (u.tur === "kritik_devamsizlik" && u.konu?.tur === "katilimci") {
    return `${TUR_HEDEFLERI.kritik_devamsizlik}?${KISI_PARAMETRESI}=${encodeURIComponent(u.konu.id)}`;
  }
  if (u.tur === "ekip_dikkat") {
    const neden = EKIP_DIKKAT_HEDEFLERI.find(([ad]) =>
      u.aciklama.startsWith(ad),
    );
    return neden?.[1] ?? u.baglanti;
  }
  return Object.hasOwn(TUR_HEDEFLERI, u.tur)
    ? TUR_HEDEFLERI[u.tur as keyof typeof TUR_HEDEFLERI]
    : u.baglanti;
}

/** İlk kurulumda açık gelen türler. */
export function ilkKurulumAcikTurler(): Set<UyariTuru> {
  return new Set(
    UYARI_TURLERI.filter((t) => t.ilkKurulumAcik).map((t) => t.kod),
  );
}

/**
 * Epic 7'nin kendi eşikleri ve ilk kurulum değerleri (AC-07.2; Sıla Ergezen,
 * 14 Aralık). Bunlar ve türlerin aç/kapat durumu Epic 7'nin ayar tablosunda
 * tutulur; Direktörlük Uyarılar sayfasından değiştirir, "Varsayılana dön" bu
 * değerlere döndürür (E7-T06). Devam eşiği (izleme.critical_thresholds) ve
 * yetkinlik başına "İlerleme yok" eşiği (competency_thresholds) yerinde kalır;
 * Uyarılar sayfası onları kendi tablolarından okur ve oraya yazar.
 */
export const EPIC7_ESIKLERI = {
  /**
   * Ürün hedefinin gerisinde: programın yarısı geçtiği halde gerçekleşen ürün
   * sayısı hedefin bu yüzdesinin altındaysa uyarı açılır.
   */
  urun_hedefi_yuzde: { ad: "Ürün hedefi (%)", varsayilan: 50 },
  /** Birden fazla dönem ilerleme yok: ardışık dönem sayısı. */
  donem_sayisi: { ad: "Dönem sayısı", varsayilan: 2 },
  /** Talep yanıt bekliyor: ilk yanıtı olmayan talebin gün sınırı (E7-T02). */
  talep_suresi_gun: { ad: "Talep süresi (gün)", varsayilan: 10 },
} as const satisfies Record<string, { ad: string; varsayilan: number }>;

export type Epic7Esigi = keyof typeof EPIC7_ESIKLERI;

/** Uyarının konusu: ekip, katılımcı ya da etkinlik. */
export type KonuTuru = "ekip" | "katilimci" | "etkinlik" | "program";

/**
 * Konu türünün veritabanındaki değeri (izleme.alerts.subject_type). "program"
 * divizyon-veri#266 ile eklendi (Selçuk, 15 Aralık): program düzeyi uyarı
 * (Ürün hedefinin gerisinde); kimlik program döneminin anahtarı, yani
 * zincirin ilk iterasyonu.
 */
export const KONU_TURU_DB: Readonly<
  Record<KonuTuru, "team" | "participant" | "event" | "program">
> = {
  ekip: "team",
  katilimci: "participant",
  etkinlik: "event",
  program: "program",
};

export interface UyariKonusu {
  tur: KonuTuru;
  /**
   * Konunun kimliği: katılımcıda ortak.users.id, etkinlikte ortak.events.id,
   * ekipte ekip kimliği. Ad tutulmaz; ekranda kaynaktan okunur.
   */
  id: string;
}

/**
 * Kural fonksiyonunun döndürdüğü, o an dikkat gerektiren durum. Kuralı
 * tanımlayan epic doldurur. Alanlar izleme.alerts ile aynı
 * (divizyon-veri docs/izleme/uyari-bicimi.md).
 */
export interface UyariDurumu {
  /** Uyarı türünün kodu (UYARI_TURLERI; alert_types.key). */
  tur: UyariTuru;
  konu: UyariKonusu;
  /**
   * Konunun ekibi (squad_ref): filtre ve ekip detayındaki sayı için. Ekip
   * uyarısında ekibin kendisi; ekibi olmayan konuda null.
   */
  ekipRef: string | null;
  /**
   * Kısa açıklama; metni kuralı tanımlayan epic verir. Kişi adı, talep
   * içeriği, Günlük kaydı, akran eşiği altındaki puan yazılmaz.
   */
  aciklama: string;
  deger: number;
  /** Karşılaştırılan eşik; eşiksiz türde null. */
  esik: number | null;
  /** Kaynak ekrana göreli bağlantı ("/" ile başlar). */
  baglanti: string;
}

/** Bir epicin uyarı türü için kural fonksiyonu. */
export interface UyariKurali {
  tur: UyariTuru;
  hesapla(): Promise<readonly UyariDurumu[]>;
}

/**
 * Kapanma nedeni (izleme.alerts.close_reason). Tür kapatılınca kapanma
 * (type_disabled) veritabanı tetikleyicisinde; sunucu yazmaz.
 */
export type KapanmaNedeni =
  "resolved" | "participant_inactive" | "type_disabled";

/** Kayıtlı uyarı (kapanan da kayıtta kalır). */
export interface KayitliUyari extends UyariDurumu {
  id: string;
  /** İlk görüldüğü hesaplamanın zamanı (ISO; opened_at). */
  ilkGorulme: string;
  /** Son görüldüğü hesaplamanın zamanı (ISO; last_seen_at). */
  sonGorulme: string;
  durum: "acik" | "kapali";
  /** Kapanma anı (ISO; closed_at); açıksa null. */
  kapanma: string | null;
  kapanmaNedeni: KapanmaNedeni | null;
}

export interface UyariDegisiklikleri {
  /** Açılacak uyarılar (opened_at = last_seen_at = hesaplama zamanı). */
  acilacak: (UyariDurumu & { ilkGorulme: string; sonGorulme: string })[];
  /**
   * Süren her açık uyarı: değer, eşik, açıklama, bağlantı, ekip ve
   * last_seen_at güncellenir (değer aynı olsa da son görülme yazılır).
   */
  guncellenecek: (Pick<
    KayitliUyari,
    "id" | "deger" | "esik" | "aciklama" | "baglanti" | "ekipRef"
  > & { sonGorulme: string })[];
  /** Kapanacak uyarılar (closed_at = hesaplama zamanı). */
  kapanacak: {
    id: string;
    kapanma: string;
    neden: Exclude<KapanmaNedeni, "type_disabled">;
  }[];
}

export interface UzlastirmaSecenekleri {
  /** Hesaplamanın zamanı (alert_runs.ran_at). */
  simdi: Date;
  /**
   * Bu hesaplamada kuralı başarıyla çağrılan türler. Yalnızca bu türlerin
   * açık uyarıları "resolved" ile kapanabilir; hata veren türün açık
   * uyarılarına dokunulmaz (PO, 14 Aralık).
   */
  hesaplananTurler: ReadonlySet<UyariTuru>;
  /** Devre dışı katılımcıların kimlikleri. */
  devreDisiKatilimcilar: ReadonlySet<string>;
}

/** Tür + konu anahtarı: aynı anahtarda tek açık uyarı olur. */
export function uyariAnahtari(u: Pick<UyariDurumu, "tur" | "konu">): string {
  return `${u.tur}|${u.konu.tur}|${u.konu.id}`;
}

function devreDisiMi(
  u: Pick<UyariDurumu, "konu">,
  devreDisi: ReadonlySet<string>,
): boolean {
  return u.konu.tur === "katilimci" && devreDisi.has(u.konu.id);
}

/**
 * Kural sonuçlarını kayıtlı uyarılarla karşılaştırır; yazılacak değişiklikleri
 * döndürür. Aynı anahtar için birden çok durum dönerse ilki alınır.
 */
export function uyarilariUzlastir(
  kayitli: readonly KayitliUyari[],
  durumlar: readonly UyariDurumu[],
  s: UzlastirmaSecenekleri,
): UyariDegisiklikleri {
  const an = s.simdi.toISOString();

  const guncel = new Map<string, UyariDurumu>();
  for (const d of durumlar) {
    if (!s.hesaplananTurler.has(d.tur)) continue;
    if (devreDisiMi(d, s.devreDisiKatilimcilar)) continue;
    const k = uyariAnahtari(d);
    if (!guncel.has(k)) guncel.set(k, d);
  }

  const acik = new Map<string, KayitliUyari>();
  for (const u of kayitli) {
    if (u.durum === "acik") acik.set(uyariAnahtari(u), u);
  }

  const degisiklik: UyariDegisiklikleri = {
    acilacak: [],
    guncellenecek: [],
    kapanacak: [],
  };

  for (const [k, d] of guncel) {
    const u = acik.get(k);
    if (!u) {
      degisiklik.acilacak.push({ ...d, ilkGorulme: an, sonGorulme: an });
      continue;
    }
    degisiklik.guncellenecek.push({
      id: u.id,
      deger: d.deger,
      esik: d.esik,
      aciklama: d.aciklama,
      baglanti: d.baglanti,
      ekipRef: d.ekipRef,
      sonGorulme: an,
    });
  }

  for (const [k, u] of acik) {
    if (guncel.has(k)) continue;
    // Devre dışı katılımcının açık uyarısı, türü hesaplanmasa da kapanır.
    if (devreDisiMi(u, s.devreDisiKatilimcilar)) {
      degisiklik.kapanacak.push({
        id: u.id,
        kapanma: an,
        neden: "participant_inactive",
      });
    } else if (s.hesaplananTurler.has(u.tur)) {
      degisiklik.kapanacak.push({ id: u.id, kapanma: an, neden: "resolved" });
    }
  }

  return degisiklik;
}

export interface HesaplamaSonucu {
  durumlar: UyariDurumu[];
  /** Kuralı başarıyla çağrılan türler. */
  hesaplananTurler: Set<UyariTuru>;
  /** Kuralı hata veren türler (açık uyarılarına dokunulmaz). */
  hataliTurler: UyariTuru[];
}

/**
 * Açık türlerin kurallarını aynı anda çağırır; kapalı türün kuralı
 * çağrılmaz. Hata veren kural ötekileri durdurmaz. Bir kuralın döndürdüğü
 * başka türdeki durum yok sayılır.
 */
export async function uyarilariHesapla(
  kurallar: readonly UyariKurali[],
  acikTurler: ReadonlySet<UyariTuru>,
): Promise<HesaplamaSonucu> {
  const cagrilacak = kurallar.filter((k) => acikTurler.has(k.tur));
  const sonuclar = await Promise.allSettled(cagrilacak.map((k) => k.hesapla()));
  const sonuc: HesaplamaSonucu = {
    durumlar: [],
    hesaplananTurler: new Set(),
    hataliTurler: [],
  };
  sonuclar.forEach((r, i) => {
    const tur = cagrilacak[i].tur;
    if (r.status === "rejected") {
      sonuc.hataliTurler.push(tur);
      return;
    }
    sonuc.hesaplananTurler.add(tur);
    sonuc.durumlar.push(...r.value.filter((d) => d.tur === tur));
  });
  return sonuc;
}
