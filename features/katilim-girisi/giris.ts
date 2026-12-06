import { z } from "zod";

import { istanbulGunu, type Gun, type KayitDurumu } from "@/lib/devam";
import { kimlik, tarih } from "@/lib/dogrulama";
import type { TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Etkinlik bazında elle katılım girişi (T-1.3, US-1).
//
// Akış: gün seçilir → o günün etkinlikleri listelenir → etkinlik seçilir →
// katılımcılar önceki kayıtlarıyla listelenir → her kişiye Katıldı,
// Katılmadı, Mazeretli ya da Online seçilip kaydedilir. Yeniden kaydetmede
// kayıt güncellenir (participant_id + event_id tekil; divizyon-veri#74).
//
// Ekran yalnızca Direktörlüğe açık (lib/yetki.ts · manuel_katilim). Ekran
// kişinin adını ve katılımını gösterdiği için gösterilen her katılımcı
// erişim kaydına yazılır (Kural 5).

/** Ekrandaki etiket → izleme.attendance.status kodu. CSV ile aynı dört değer. */
export const DURUM_SECENEKLERI = [
  { etiket: "Katıldı", kod: "attended" },
  { etiket: "Katılmadı", kod: "absent" },
  { etiket: "Mazeretli", kod: "excused" },
  { etiket: "Online", kod: "online" },
] as const satisfies ReadonlyArray<{ etiket: string; kod: KayitDurumu }>;

const DURUM_KODLARI = DURUM_SECENEKLERI.map((s) => s.kod) as [
  KayitDurumu,
  ...KayitDurumu[],
];

/** Ekrandan girilen kayıtların şema sürümü (attendance.schema_version). */
export const EKRAN_SEMA_SURUMU = "1";

export interface Etkinlik {
  id: number;
  baslik: string;
  /** ortak.events.kind */
  tur: string;
  /** ISO zaman damgası */
  baslangic: string;
}

export interface Katilimci {
  id: string;
  ad: string;
}

/** Etkinlik için daha önce girilmiş kayıt. */
export interface MevcutKayit {
  katilimciId: string;
  /** Kayıt listede olmayan biri için girildiyse adı buradan alınır. */
  ad: string;
  durum: KayitDurumu;
  aktif: boolean;
}

/** izleme.attendance'a yazılan satır. */
export interface KatilimKaydi {
  participant_id: string;
  event_id: number;
  program_day: Gun;
  status: KayitDurumu;
  entry_method: "screen";
  schema_version: typeof EKRAN_SEMA_SURUMU;
  entered_by: string;
  source_updated_at: string;
  is_active: true;
}

export interface KatilimGirisiDeposu {
  /** Başlangıcı Türkiye saatine göre o güne düşen etkinlikler, saat sırasıyla. */
  gununEtkinlikleri(gun: Gun): Promise<Etkinlik[]>;
  etkinlik(id: number): Promise<Etkinlik | null>;
  /**
   * Etkinliğin katılımcı listesi. Kaynak henüz kararlaştırılmadı (TL'ye
   * soruldu); geçici kaynak depo dosyasında yazılı.
   */
  etkinliginKatilimcilari(etkinlik: Etkinlik, gun: Gun): Promise<Katilimci[]>;
  etkinliginKayitlari(etkinlikId: number): Promise<MevcutKayit[]>;
  kaydet(kayitlar: readonly KatilimKaydi[]): Promise<void>;
}

/** Ekranda bir katılımcı satırı. */
export interface GirisSatiri {
  id: string;
  ad: string;
  /** Aktif önceki kayıt yoksa null (henüz girilmedi). */
  durum: KayitDurumu | null;
}

export function katilimGirisiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.manuel_katilim.adres);
}

/** Adresteki ?gun= değeri; yoksa ya da geçersizse bugün (Türkiye saati). */
export function seciliGun(deger: unknown, bugun: Date): Gun {
  const sonuc = tarih().safeParse(Array.isArray(deger) ? deger[0] : deger);
  return sonuc.success ? sonuc.data : istanbulGunu(bugun);
}

/** Adresteki ?etkinlik= değeri; o günün etkinliklerinden biri değilse null. */
export function seciliEtkinlik(
  deger: unknown,
  etkinlikler: readonly Etkinlik[],
): Etkinlik | null {
  const metin = Array.isArray(deger) ? deger[0] : deger;
  if (typeof metin !== "string" || !/^[1-9][0-9]{0,14}$/.test(metin)) {
    return null;
  }
  return etkinlikler.find((e) => e.id === Number(metin)) ?? null;
}

/**
 * Katılımcı listesi ile önceki kayıtları birleştirir. Listede olmayan ama
 * kaydı olan kişi de gösterilir: önceki giriş kaybolmasın. Pasif kayıt
 * "girilmedi" sayılır. Ada göre (Türkçe sıralama) dizilir.
 */
export function girisSatirlari(
  katilimcilar: readonly Katilimci[],
  kayitlar: readonly MevcutKayit[],
): GirisSatiri[] {
  const satirlar = new Map<string, GirisSatiri>();
  for (const k of katilimcilar) {
    satirlar.set(k.id, { id: k.id, ad: k.ad, durum: null });
  }
  for (const kayit of kayitlar) {
    const satir = satirlar.get(kayit.katilimciId) ?? {
      id: kayit.katilimciId,
      ad: kayit.ad,
      durum: null,
    };
    satirlar.set(kayit.katilimciId, {
      ...satir,
      durum: kayit.aktif ? kayit.durum : null,
    });
  }
  return [...satirlar.values()].sort(
    (a, b) => a.ad.localeCompare(b.ad, "tr") || a.id.localeCompare(b.id),
  );
}

export type GirisEkraniSonucu =
  | {
      durum: 200;
      gun: Gun;
      etkinlikler: Etkinlik[];
      secili: Etkinlik | null;
      satirlar: GirisSatiri[];
    }
  /** 401 oturum yok · 403 rol yetmiyor · 500 veri okunamadı · 503 erişim kaydı yazılamadı */
  | { durum: 401 | 403 | 500 | 503 };

export interface GirisEkraniGirdisi {
  oturum: Oturum;
  /** Adresteki ?gun= ve ?etkinlik= değerleri. */
  gun: unknown;
  etkinlik: unknown;
  depo: KatilimGirisiDeposu;
  erisimDeposu: TopluErisimKaydiDeposu;
  simdi?: () => Date;
}

/**
 * Ekranın verisi. Sıra: rol kontrolü, veri, erişim kaydı, gösterim. Rolü
 * olmayan veri okumaz, kayıt da yazılmaz. Erişim kaydı yazılamazsa
 * katılımcılar gösterilmez (503); katılımcı listesiyle aynı kural.
 */
export async function katilimGirisiEkrani({
  oturum,
  gun: gunDegeri,
  etkinlik: etkinlikDegeri,
  depo,
  erisimDeposu,
  simdi = () => new Date(),
}: GirisEkraniGirdisi): Promise<GirisEkraniSonucu> {
  const erisim = katilimGirisiErisimi(oturum);
  if (erisim === 401 || oturum === null) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };

  const zaman = simdi();
  const gun = seciliGun(gunDegeri, zaman);

  let etkinlikler: Etkinlik[];
  let secili: Etkinlik | null;
  let satirlar: GirisSatiri[] = [];
  try {
    etkinlikler = await depo.gununEtkinlikleri(gun);
    secili = seciliEtkinlik(etkinlikDegeri, etkinlikler);
    if (secili) {
      const [katilimcilar, kayitlar] = await Promise.all([
        depo.etkinliginKatilimcilari(secili, gun),
        depo.etkinliginKayitlari(secili.id),
      ]);
      satirlar = girisSatirlari(katilimcilar, kayitlar);
    }
  } catch {
    return { durum: 500 };
  }

  if (satirlar.length > 0) {
    try {
      await erisimDeposu.ekleHepsi(
        satirlar.map((s) => ({
          kullaniciId: oturum.kullaniciId,
          katilimciId: s.id,
          ekran: "manuel_katilim" as const,
          zaman,
        })),
      );
    } catch {
      return { durum: 503 };
    }
  }

  return { durum: 200, gun, etkinlikler, secili, satirlar };
}

/** Formda bir katılımcının durum alanının adı: "durum:<katılımcı kimliği>". */
export const DURUM_ALANI = "durum:";

const formSemasi = z.object({
  etkinlikId: z
    .string()
    .regex(/^[1-9][0-9]{0,14}$/)
    .transform(Number),
  secimler: z
    .array(z.object({ katilimciId: kimlik(), durum: z.enum(DURUM_KODLARI) }))
    .min(1),
});

export type FormGirdisi = z.infer<typeof formSemasi>;

/**
 * Formu doğrular. Seçim yapılmamış katılımcı formda hiç gelmez; en az bir
 * seçim gerekir. Aynı kişi iki kez gelirse istek geçersiz sayılır.
 */
export function formuCoz(form: FormData): FormGirdisi | null {
  const secimler: { katilimciId: unknown; durum: unknown }[] = [];
  for (const [ad, deger] of form.entries()) {
    if (ad.startsWith(DURUM_ALANI)) {
      secimler.push({
        katilimciId: ad.slice(DURUM_ALANI.length),
        durum: deger,
      });
    }
  }
  const sonuc = formSemasi.safeParse({
    etkinlikId: form.get("etkinlik_id"),
    secimler,
  });
  if (!sonuc.success) return null;
  const kimlikler = new Set(sonuc.data.secimler.map((s) => s.katilimciId));
  return kimlikler.size === sonuc.data.secimler.length ? sonuc.data : null;
}

export type KaydetmeSonucu =
  | { durum: "kaydedildi"; kaydedilenSayisi: number; degismeyenSayisi: number }
  | { durum: "yetkisiz"; kod: 401 | 403 }
  | { durum: "hata"; mesaj: string };

export interface KaydetmeGirdisi {
  oturum: Oturum;
  form: FormData;
  depo: KatilimGirisiDeposu;
  simdi?: () => Date;
}

/**
 * Formdaki seçimleri kaydeder (Server Action'ın gövdesi).
 *
 * - Rol yeniden kontrol edilir: istek ekran açılmadan da gönderilebilir.
 * - Etkinlik veritabanından okunur; program günü etkinliğin başlangıcından
 *   (Türkiye saati) alınır, formdan gelmez.
 * - Yalnızca ekranda gösterilen kişiler (katılımcı listesi + önceki kaydı
 *   olanlar) kaydedilebilir; başka bir kimlik gelirse hiçbir şey yazılmaz.
 * - Durumu değişmeyen aktif kayıt yeniden yazılmaz; değişen ve yeni olanlar
 *   tek istekte yazılır (ya hepsi ya hiçbiri).
 */
export async function katilimiKaydet({
  oturum,
  form,
  depo,
  simdi = () => new Date(),
}: KaydetmeGirdisi): Promise<KaydetmeSonucu> {
  const erisim = katilimGirisiErisimi(oturum);
  if (erisim === 401 || oturum === null) return { durum: "yetkisiz", kod: 401 };
  if (erisim !== 200) return { durum: "yetkisiz", kod: 403 };

  const girdi = formuCoz(form);
  if (!girdi) {
    return {
      durum: "hata",
      mesaj: "Kaydedilecek seçim yok ya da form geçersiz.",
    };
  }

  try {
    const etkinlik = await depo.etkinlik(girdi.etkinlikId);
    if (!etkinlik) return { durum: "hata", mesaj: "Etkinlik bulunamadı." };

    const gun = istanbulGunu(new Date(etkinlik.baslangic));
    const [katilimcilar, kayitlar] = await Promise.all([
      depo.etkinliginKatilimcilari(etkinlik, gun),
      depo.etkinliginKayitlari(etkinlik.id),
    ]);
    const satirlar = new Map(
      girisSatirlari(katilimcilar, kayitlar).map((s) => [s.id, s]),
    );
    if (girdi.secimler.some((s) => !satirlar.has(s.katilimciId))) {
      return {
        durum: "hata",
        mesaj:
          "Listede olmayan bir katılımcı gönderildi; hiçbir şey kaydedilmedi.",
      };
    }

    const zaman = simdi().toISOString();
    const degisen = girdi.secimler.filter(
      (s) => satirlar.get(s.katilimciId)?.durum !== s.durum,
    );
    if (degisen.length > 0) {
      await depo.kaydet(
        degisen.map((s) => ({
          participant_id: s.katilimciId,
          event_id: etkinlik.id,
          program_day: gun,
          status: s.durum,
          entry_method: "screen",
          schema_version: EKRAN_SEMA_SURUMU,
          entered_by: oturum.kullaniciId,
          source_updated_at: zaman,
          is_active: true,
        })),
      );
    }
    return {
      durum: "kaydedildi",
      kaydedilenSayisi: degisen.length,
      degismeyenSayisi: girdi.secimler.length - degisen.length,
    };
  } catch {
    return {
      durum: "hata",
      mesaj:
        "Kayıt yapılamadı; hiçbir değişiklik kaydedilmedi. Tekrar deneyin.",
    };
  }
}
