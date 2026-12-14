import { z } from "zod";

import { istanbulGunu, type Gun } from "@/lib/devam";
import { loguDene, okumaSonucunuKaydet } from "@/lib/okuma-logu";

// Luma kayıtları · T10.1 (US-10.1.4, US-10.2.1)
//
// Luma'dan yalnızca onaylı (Going) kayıtların sayısı ve kayıt olanların adı
// alınır; etkinlik listesine Luma'dan etkinlik eklenmez (tek kaynak Dijital
// Günlük, lib/gunluk-katilim.ts). Veri kopyalanmaz (K4).
//
// Bu dosya saf mantıktır: satır doğrulama, Going sayımı, Günlük etkinliğine
// bağlama ve okumanın sırası. Luma verisinin Program İzleme'ye hangi yoldan
// geleceği henüz belli değil: API anahtarı verilmeyecek, veri başka bir yolla
// çekilecek (PR #169'da açık soru). Kaynak belli olunca yalnızca
// LumaOkumaBagimliliklari'nı gerçekleyen server-only bir depo yazılır.
//
// Alan adları Luma'nın kendi adlarıdır (docs.luma.com: etkinlik id, name,
// start_at; kayıt approval_status, user_name …). Kaynak başka adlar verirse
// şemalar ona göre uyarlanır.

/** import_log'da Luma'nın kaynak adı. */
export const LUMA_KAYNAGI = "luma";

/**
 * Sayılan tek kayıt durumu: Going (Luma: approved). Bekleme listesi
 * (waitlist), onay bekleyen (pending_approval), davetli (invited), reddedilen
 * (declined) ve session sayılmaz. İptal eden kayıt Luma'da declined olur.
 * Luma'da check-in kullanılmaz; katılan sayısı Dijital Günlük'ten gelir.
 */
export const ONAYLI_DURUM = "approved";

const bosaNull = (d: unknown) => (d === "" ? null : d);
const secimliMetin = z.preprocess(bosaNull, z.string().nullish());

/** /v1/calendars/events/list'in bir etkinliği (kullanılan alanlar). */
export const lumaEtkinlikSemasi = z.object({
  id: z.string().min(1),
  name: secimliMetin,
  start_at: secimliMetin,
});

/** /v1/events/guests/list'in bir kaydı (kullanılan alanlar; e-posta alınmaz). */
export const lumaKonukSemasi = z.object({
  approval_status: z.string(),
  user_name: secimliMetin,
  user_first_name: secimliMetin,
  user_last_name: secimliMetin,
});

export type LumaKonugu = z.infer<typeof lumaKonukSemasi>;

/** Luma etkinliği: kimlik, ad ve Türkiye saatine göre gün. */
export interface LumaEtkinligi {
  id: string;
  ad: string | null;
  gun: Gun | null;
}

/**
 * Ham etkinlik listesini doğrular. Kimliği olmayan satır atlanır ve sayılır;
 * başlangıcı okunamayan etkinliğin günü null olur (yalnızca adla eşleşir).
 */
export function lumaEtkinlikleriniDogrula(ham: readonly unknown[]): {
  etkinlikler: LumaEtkinligi[];
  reddedilen: number;
} {
  const etkinlikler: LumaEtkinligi[] = [];
  let reddedilen = 0;
  for (const girdi of ham) {
    const sonuc = lumaEtkinlikSemasi.safeParse(girdi);
    if (!sonuc.success) {
      reddedilen += 1;
      continue;
    }
    const { id, name, start_at } = sonuc.data;
    etkinlikler.push({ id, ad: name ?? null, gun: gunOku(start_at) });
  }
  return { etkinlikler, reddedilen };
}

function gunOku(an: string | null | undefined): Gun | null {
  if (!an) return null;
  const tarih = new Date(an);
  return Number.isNaN(tarih.getTime()) ? null : istanbulGunu(tarih);
}

/** Bir etkinliğin Going kayıtları. */
export interface LumaKayitlari {
  sayi: number;
  /** Kayıt olanların adları, Türkçe alfabe sırasıyla; adı olmayan sayılır ama listede yok. */
  adlar: string[];
}

const tr = new Intl.Collator("tr", { sensitivity: "base" });

function konukAdi(k: LumaKonugu): string | null {
  const ad = k.user_name?.trim();
  if (ad) return ad;
  const parcalar = [k.user_first_name, k.user_last_name]
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p));
  return parcalar.length > 0 ? parcalar.join(" ") : null;
}

/**
 * Yalnızca Going (approved) kayıtları sayar ve adlarını verir. Doğrulanamayan
 * kayıt sayılmaz ve reddedilen olarak döner.
 */
export function onayliKayitlar(ham: readonly unknown[]): LumaKayitlari & {
  reddedilen: number;
} {
  let sayi = 0;
  let reddedilen = 0;
  const adlar: string[] = [];
  for (const girdi of ham) {
    const sonuc = lumaKonukSemasi.safeParse(girdi);
    if (!sonuc.success) {
      reddedilen += 1;
      continue;
    }
    if (sonuc.data.approval_status !== ONAYLI_DURUM) continue;
    sayi += 1;
    const ad = konukAdi(sonuc.data);
    if (ad) adlar.push(ad);
  }
  return { sayi, adlar: adlar.sort(tr.compare), reddedilen };
}

/**
 * Ad eşleşmesinin anahtarı: baştaki/sondaki boşluk atılır, iç boşluklar teke
 * iner, Türkçe küçük harfe çevrilir. Başka bir normalleştirme yapılmaz.
 */
export function adAnahtari(ad: string): string {
  return ad.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr");
}

/** Bağlamada kullanılan Günlük etkinliği alanları. */
export interface BaglanacakEtkinlik {
  id: string;
  baslik: string | null;
  gun: Gun;
}

/**
 * Günlük etkinliklerini Luma etkinliklerine bağlar: Günlük etkinlik kimliği →
 * Luma etkinlik kimliği (karşılığı yoksa null).
 *
 * - Aynı adla bağlanır.
 * - Aynı adı taşıyan birden çok etkinlik varsa (Günlük'te ya da Luma'da)
 *   tarih de eşleşmeye girer: Luma etkinliğinin Türkiye günü = Günlük günü.
 * - Ad ve tarih birlikte de tek bir Luma etkinliğine inmiyorsa bağlanmaz
 *   ("Kayıt yok"); yanlış etkinliğin kaydını göstermemek için.
 * - Adı olmayan Günlük etkinliği bağlanmaz.
 * Günlük'te karşılığı olmayan Luma etkinliği sonuçta yer almaz.
 */
export function etkinlikleriBagla(
  gunluk: readonly BaglanacakEtkinlik[],
  luma: readonly LumaEtkinligi[],
): Map<string, string | null> {
  const lumaAdla = new Map<string, LumaEtkinligi[]>();
  for (const e of luma) {
    if (!e.ad) continue;
    const anahtar = adAnahtari(e.ad);
    lumaAdla.set(anahtar, [...(lumaAdla.get(anahtar) ?? []), e]);
  }
  const gunlukAdSayisi = new Map<string, number>();
  for (const e of gunluk) {
    if (!e.baslik) continue;
    const anahtar = adAnahtari(e.baslik);
    gunlukAdSayisi.set(anahtar, (gunlukAdSayisi.get(anahtar) ?? 0) + 1);
  }

  const sonuc = new Map<string, string | null>();
  for (const e of gunluk) {
    if (!e.baslik) {
      sonuc.set(e.id, null);
      continue;
    }
    const anahtar = adAnahtari(e.baslik);
    const adaylar = lumaAdla.get(anahtar) ?? [];
    const tarihGerekli =
      adaylar.length > 1 || (gunlukAdSayisi.get(anahtar) ?? 0) > 1;
    const eslesen = tarihGerekli
      ? adaylar.filter((l) => l.gun === e.gun)
      : adaylar;
    sonuc.set(e.id, eslesen.length === 1 ? eslesen[0].id : null);
  }
  return sonuc;
}

/** import_log'a yazılacak Luma okuma özeti (mode: screen). */
export interface LumaAktarimLogu {
  baslangic: Date;
  bitis: Date;
  sonuc: "success" | "partial" | "failed";
  islenen: number;
  reddedilen: number;
}

/** Okumanın dış işleri; server-only istemcide gerçeklenir. */
export interface LumaOkumaBagimliliklari {
  /** Luma kaynağı tanımlı mı; değilse okunmaz. */
  kaynakVar(): boolean;
  /** Takvimin bütün etkinlikleri (ham). */
  etkinlikleriOku(): Promise<readonly unknown[]>;
  /** Bir etkinliğin kayıtları (ham). */
  kayitlariOku(lumaEtkinlikId: string): Promise<readonly unknown[]>;
  logYaz(log: LumaAktarimLogu): Promise<void>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

/**
 * Luma kaynağı belli olana kadar kullanılan bağımlılık: kaynak yok, hiçbir
 * şey okunmaz ve yazılmaz (lumaKayitlariniOku "kaynak_yok" döner).
 */
export const LUMA_KAYNAGI_YOK: LumaOkumaBagimliliklari = {
  kaynakVar: () => false,
  etkinlikleriOku: () => Promise.reject(new Error("Luma kaynağı yok.")),
  kayitlariOku: () => Promise.reject(new Error("Luma kaynağı yok.")),
  logYaz: () => Promise.resolve(),
};

export type LumaOkumaSonucu =
  /** Luma kaynağı henüz yok; Luma verisi hiç alınmadı. */
  | { durum: "kaynak_yok" }
  /** Okuma başarısız; ekran uyarı gösterir, son başarılı veri kalır. */
  | { durum: "hata" }
  | {
      durum: "tamam";
      /** Günlük etkinlik kimliği → Going kayıtları; karşılığı yoksa null ("Kayıt yok"). */
      kayitlar: Map<string, LumaKayitlari | null>;
    };

/**
 * Okuma hatasını sunucu log'una yazar: yalnızca aşama ve mesaj; kayıt ya da
 * kişi adı yazılmaz.
 */
export function lumaHatasiniKaydet(asama: string, hata: unknown): void {
  const mesaj = hata instanceof Error ? hata.message : String(hata);
  console.error("[luma] okuma hatası", { asama, mesaj });
}

/**
 * Günlük etkinliklerinin Luma kayıtlarını okur:
 *   1. Kaynak yoksa okunmaz ("kaynak_yok").
 *   2. Etkinlikler okunur ve Günlük etkinliklerine bağlanır.
 *   3. Yalnızca bağlanan Luma etkinliklerinin kayıtları okunur.
 *   4. Okuma import_log'a yazılır (source luma, mode screen).
 * Bir adım hata verirse "hata" döner ve başarısız okuma log'a yazılmaya
 * çalışılır; önceki veriyi tutmak çağıranın işi.
 */
export async function lumaKayitlariniOku(
  gunlukEtkinlikleri: readonly BaglanacakEtkinlik[],
  b: LumaOkumaBagimliliklari,
): Promise<LumaOkumaSonucu> {
  if (!b.kaynakVar()) return { durum: "kaynak_yok" };
  const simdi = b.simdi ?? (() => new Date());
  const baslangic = simdi();

  let sonuc: LumaOkumaSonucu;
  let log: LumaAktarimLogu;
  try {
    const ham = await b.etkinlikleriOku();
    const { etkinlikler, reddedilen: etkinlikRed } =
      lumaEtkinlikleriniDogrula(ham);
    const baglar = etkinlikleriBagla(gunlukEtkinlikleri, etkinlikler);

    // Etkinliklerin kayıtları birbirini beklemez (Performans 4).
    const lumaIdleri = [...new Set(baglar.values())].filter(
      (id): id is string => id !== null,
    );
    const hamKayitlar = await Promise.all(
      lumaIdleri.map((id) => b.kayitlariOku(id)),
    );
    const lumaKayitlari = new Map<string, LumaKayitlari>();
    let konukRed = 0;
    lumaIdleri.forEach((lumaId, i) => {
      const { reddedilen, ...kayit } = onayliKayitlar(hamKayitlar[i]);
      konukRed += reddedilen;
      lumaKayitlari.set(lumaId, kayit);
    });

    const kayitlar = new Map<string, LumaKayitlari | null>();
    for (const [gunlukId, lumaId] of baglar) {
      kayitlar.set(
        gunlukId,
        lumaId === null ? null : (lumaKayitlari.get(lumaId) ?? null),
      );
    }

    const reddedilen = etkinlikRed + konukRed;
    sonuc = { durum: "tamam", kayitlar };
    log = {
      baslangic,
      bitis: simdi(),
      sonuc:
        reddedilen === 0
          ? "success"
          : etkinlikler.length > 0
            ? "partial"
            : "failed",
      islenen: etkinlikler.length,
      reddedilen,
    };
  } catch (hata) {
    lumaHatasiniKaydet("okuma", hata);
    sonuc = { durum: "hata" };
    log = {
      baslangic,
      bitis: simdi(),
      sonuc: "failed",
      islenen: 0,
      reddedilen: 0,
    };
  }

  // Log yazılamazsa okuma sonucu bozulmaz; yalnızca sunucu log'una düşer.
  // Yazım yanıttan sonra (Performans 2).
  okumaSonucunuKaydet(LUMA_KAYNAGI, log.sonuc, log.bitis);
  await loguDene(LUMA_KAYNAGI, async () => {
    try {
      await b.logYaz(log);
    } catch (hata) {
      lumaHatasiniKaydet("log", hata);
    }
  });
  return sonuc;
}
