import type { AcikUyariOzeti } from "@/components/AcikUyarilar";
import type { KonuTuru, UyariKonusu } from "@/lib/uyari";
import type { UyariOkumaSonucu } from "@/lib/uyari-kayit";
import {
  ekraniGorebilir,
  kisiselVeriyiGorebilir,
  type Oturum,
} from "@/lib/yetki";

// Üst bardaki zil ve uyarılar modalı · 195 (Sıla, 18 Aralık). Zil, Uyarılar
// ekranını görebilen role çizilir. Modal açılınca önce hesaplama çalışır
// (Uyarılar sayfası açılışıyla aynı; Selçuk, 18 Aralık: Uyarılar menüden
// kalkınca zil eski hesaplamada kalıyordu), sonra açık uyarılar okunur.
// Rozet sayısı hesaplama tetiklemez.
//
// Sayfayla gelen listede ad ve konu kimliği yok: yalnız tür, konu türü,
// açıklama, değer / eşik, ilk görülme, karar durumu ve kaynak bağlantısı.
// Pencere açılınca ekip ve katılımcı adları da gelir; Uyarılar sayfasıyla
// aynı kural (PO Sıla Ergezen, 15 Aralık): katılımcı adı erişim kaydıyla
// birlikte, açılış başına tek satır; kayıt yazılamazsa katılımcı adı yok.
// Kart bilgisi bildirim açılınca ayrı okunur (konu-karti.ts). Açıklamada kişi adı
// yazılmaz (lib/uyari.ts), bu yüzden erişim kaydı gerekmez. Konu kimliği ve
// karar notu istemciye gönderilmez.

export type ZilUyarisi = AcikUyariOzeti & {
  konuTuru: KonuTuru;
  /** Uyarının ekibi ya da katılımcısı; yalnız pencere açılınca okunur. */
  konu?: UyariKonusu & { ad: string };
};

/** Pencere açılışında ad okuma ve erişim kaydı. */
export interface ZilAdlari {
  /** Ekip ve katılımcı adları (konuAnahtari ile); okunamazsa boş. */
  oku: (
    konular: readonly UyariKonusu[],
  ) => Promise<ReadonlyMap<string, string>>;
  erisimKaydiYaz: (kullaniciId: string) => Promise<void>;
}

export const konuAnahtari = (k: UyariKonusu) => `${k.tur}|${k.id}`;

export type ZilOkumasi =
  | { durum: "tamam"; uyarilar: ZilUyarisi[] }
  | { durum: "yetkisiz" }
  | { durum: "hata" };

/** Rozetteki sayı; açık uyarı yoksa ya da okunamadıysa rozet yok. */
export function zilRozeti(sayi: number | null): string | null {
  if (sayi === null || sayi <= 0) return null;
  return sayi > 99 ? "99+" : String(sayi);
}

/** Zil düğmesinin ekran okuyucu adı. */
export function zilEtiketi(sayi: number | null): string {
  if (sayi === null) return "Uyarılar";
  return sayi === 0 ? "Uyarılar, açık uyarı yok" : `Uyarılar, ${sayi} açık`;
}

/** Zil bu role çizilir mi? Uyarılar ekranıyla aynı kural (lib/yetki.ts). */
export function zilGorunur(oturum: Oturum): boolean {
  return ekraniGorebilir(oturum?.rol ?? null, "uyarilar");
}

/**
 * Modalın verisi. Önce rol, sonra hesaplama, sonra okuma; izin
 * (has_permission · alerts · read) okumanın içinde aranır. Hesaplama hata
 * verirse son hesaplamanın sonuçları okunur. Fırlatmaz.
 */
export async function zilUyarilariniOku({
  oturum,
  hesapla,
  oku,
  adlar,
}: {
  oturum: Oturum;
  /** lib/supabase/uyari-deposu.ts · uyarilariYenile */
  hesapla?: (kullaniciId: string) => Promise<unknown>;
  /** lib/supabase/uyari-deposu.ts · uyarilariOku */
  oku: () => Promise<UyariOkumaSonucu>;
  /** Verilmezse adlar okunmaz (sayfayla gelen liste). */
  adlar?: ZilAdlari;
}): Promise<ZilOkumasi> {
  if (!zilGorunur(oturum) || oturum === null) return { durum: "yetkisiz" };
  if (hesapla) await hesapla(oturum.kullaniciId).catch(() => undefined);
  try {
    const sonuc = await oku();
    if (sonuc.durum !== "tamam") return { durum: sonuc.durum };
    const konular = sonuc.acik.map((u) => u.konu);
    const kisiVar = konular.some((k) => k.tur === "katilimci");
    const [okunanAdlar, kayitYazildi] = adlar
      ? await Promise.all([
          adlar.oku(konular).catch(() => new Map<string, string>()),
          kisiVar && kisiselVeriyiGorebilir(oturum.rol)
            ? adlar.erisimKaydiYaz(oturum.kullaniciId).then(
                () => true,
                () => false,
              )
            : false,
        ])
      : [new Map<string, string>(), false];
    const konuBilgisi = (k: UyariKonusu) => {
      const ad = okunanAdlar.get(konuAnahtari(k));
      if (!ad || (k.tur === "katilimci" && !kayitYazildi)) return {};
      return { konu: { ...k, ad } };
    };
    return {
      durum: "tamam",
      uyarilar: sonuc.acik.map((u) => ({
        ...konuBilgisi(u.konu),
        id: u.id,
        tur: u.tur,
        konuTuru: u.konu.tur,
        aciklama: u.aciklama,
        deger: u.deger,
        esik: u.esik,
        ilkGorulme: u.ilkGorulme,
        kararDurumu: u.kararDurumu,
        baglanti: u.baglanti,
      })),
    };
  } catch {
    return { durum: "hata" };
  }
}

/**
 * Yeni uyarı geldi mi? Zil, açık uyarı sayısı arttığında bir kez sallanır.
 * Sayılardan biri bilinmiyorsa (okunamadı) sallanmaz; azalma ya da eşitlik
 * yeni uyarı değildir.
 */
export function yeniUyariGeldi(
  onceki: number | null,
  simdi: number | null,
): boolean {
  return onceki !== null && simdi !== null && simdi > onceki;
}

/** Zilin aralıklı sayı okuması: rol yoksa null (izin okumanın içinde). */
export async function zilSayisiniOku({
  oturum,
  oku,
}: {
  oturum: Oturum;
  /** lib/supabase/uyari-deposu.ts · acikUyariSayisiniOku (fırlatmaz) */
  oku: () => Promise<number | null>;
}): Promise<number | null> {
  if (!zilGorunur(oturum)) return null;
  try {
    return await oku();
  } catch {
    return null;
  }
}
