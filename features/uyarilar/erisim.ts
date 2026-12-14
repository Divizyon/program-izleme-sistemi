import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

import type { Hesaplama, Uyari, UyariTuru } from "./liste";

// Uyarılar sayfası (E7-T04). Yalnızca Direktörlüğe açıktır (AC-01.10); rol
// kararı lib/yetki.ts'ten gelir. Veri service_role ile okunduğu için ayrıca
// ortak.has_permission('izleme', 'alerts', 'read') aranır (divizyon-veri
// docs/izleme/uyari-bicimi.md · Yetki).
//
// Sıra: rol, izin, hesaplama, okuma. Hesaplama (E7-T01) sayfa açılışında ve
// "Yenile"de çalışır; açılan ve kapanan uyarılar okumaya yansısın diye okuma
// hesaplamayı bekler. Hesaplama hata verirse kayıtta duran son durum
// gösterilir ve ekran bunu söyler.

export function uyarilarErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.uyarilar.adres);
}

export interface UyariVerisi {
  uyarilar: readonly Uyari[];
  turler: readonly UyariTuru[];
  /** En son hesaplama; hiç hesaplama yapılmadıysa null. */
  sonHesaplama: Hesaplama | null;
  /** Son hesaplamada hata veren türlerin son başarılı hesaplaması. */
  sonBasarili: ReadonlyMap<string, Date | null>;
}

export interface UyariBagimliliklari {
  /** has_permission('izleme', 'alerts', 'read'); okunamazsa hata fırlatır. */
  izinVar(): Promise<boolean>;
  /** E7-T01'in hesaplaması; hata verirse fırlatır. */
  hesapla(kullaniciId: string): Promise<void>;
  /** Okunamazsa null. */
  oku(): Promise<UyariVerisi | null>;
}

export type UyariErisimSonucu =
  | {
      durum: 200;
      /** Okunamadıysa null; ekran "okunamadı" der. */
      veri: UyariVerisi | null;
      /** Bu açılıştaki hesaplama hata verdiyse false. */
      hesaplandi: boolean;
    }
  /** 401 oturum yok · 403 rol ya da izin yok · 503 izin okunamadı */
  | { durum: 401 | 403 | 503 };

export async function uyarilaraEris({
  oturum,
  bagimliliklar,
}: {
  oturum: Oturum;
  bagimliliklar: UyariBagimliliklari;
}): Promise<UyariErisimSonucu> {
  const erisim = uyarilarErisimi(oturum);
  if (erisim === 401 || oturum === null) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };

  let izin: boolean;
  try {
    izin = await bagimliliklar.izinVar();
  } catch {
    return { durum: 503 };
  }
  if (!izin) return { durum: 403 };

  let hesaplandi = true;
  try {
    await bagimliliklar.hesapla(oturum.kullaniciId);
  } catch {
    hesaplandi = false;
  }

  const veri = await bagimliliklar.oku().catch(() => null);
  return { durum: 200, veri, hesaplandi };
}
