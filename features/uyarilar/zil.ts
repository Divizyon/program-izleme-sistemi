import type { AcikUyariOzeti } from "@/components/AcikUyarilar";
import type { KonuTuru } from "@/lib/uyari";
import type { UyariOkumaSonucu } from "@/lib/uyari-kayit";
import { ekraniGorebilir, type Oturum } from "@/lib/yetki";

// Üst bardaki zil ve uyarılar modalı · 195 (Sıla, 18 Aralık). Zil, Uyarılar
// ekranını görebilen role çizilir. Modal açılınca önce hesaplama çalışır
// (Uyarılar sayfası açılışıyla aynı; Selçuk, 18 Aralık: Uyarılar menüden
// kalkınca zil eski hesaplamada kalıyordu), sonra açık uyarılar okunur.
// Rozet sayısı hesaplama tetiklemez.
//
// Listede kişi adı yok: istemciye yalnız tür, konu türü, açıklama, değer /
// eşik, ilk görülme, karar durumu ve kaynak bağlantısı gider. Ekip ve
// katılımcı bilgisi bildirim açılınca ayrı okunur (konu-karti.ts). Açıklamada kişi adı
// yazılmaz (lib/uyari.ts), bu yüzden erişim kaydı gerekmez. Konu kimliği ve
// karar notu istemciye gönderilmez.

export type ZilUyarisi = AcikUyariOzeti & { konuTuru: KonuTuru };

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
}: {
  oturum: Oturum;
  /** lib/supabase/uyari-deposu.ts · uyarilariYenile */
  hesapla?: (kullaniciId: string) => Promise<unknown>;
  /** lib/supabase/uyari-deposu.ts · uyarilariOku */
  oku: () => Promise<UyariOkumaSonucu>;
}): Promise<ZilOkumasi> {
  if (!zilGorunur(oturum) || oturum === null) return { durum: "yetkisiz" };
  if (hesapla) await hesapla(oturum.kullaniciId).catch(() => undefined);
  try {
    const sonuc = await oku();
    if (sonuc.durum !== "tamam") return { durum: sonuc.durum };
    return {
      durum: "tamam",
      uyarilar: sonuc.acik.map((u) => ({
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
