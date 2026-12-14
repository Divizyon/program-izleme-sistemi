import type { UyariYenilemeSonucu } from "@/lib/uyari-kayit";
import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

import type { UyariVerisi } from "./liste";

// Uyarılar sayfası (E7-T04). Yalnızca Direktörlüğe açıktır (AC-01.10); rol
// kararı lib/yetki.ts'ten gelir. İzin (has_permission('izleme', 'alerts',
// 'read')) E7-T01'in uyarilariYenile ve uyarilariOku fonksiyonlarının
// içinde aranır; izin yoksa ikisi de "yetkisiz" döner ve ekran 403 verir.
//
// Sıra: rol, hesaplama, okuma. Hesaplama sayfa açılışında ve "Yenile"de
// çalışır; açılan ve kapanan uyarılar okumaya yansısın diye okuma
// hesaplamayı bekler. Hesaplama hata verirse kayıtta duran son durum
// gösterilir ve ekran bunu söyler.

export function uyarilarErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.uyarilar.adres);
}

export type UyariOkumasi =
  | { durum: "tamam"; veri: UyariVerisi }
  | { durum: "yetkisiz" }
  | { durum: "hata" };

export interface UyariBagimliliklari {
  /** E7-T01 · uyarilariYenile; fırlatmaz, sonuç döner. */
  hesapla(kullaniciId: string): Promise<UyariYenilemeSonucu>;
  /** E7-T01 · uyarilariOku ve ekip adları. */
  oku(): Promise<UyariOkumasi>;
}

export type UyariErisimSonucu =
  | {
      durum: 200;
      /** Okunamadıysa null; ekran "okunamadı" der. */
      veri: UyariVerisi | null;
      /** Bu açılıştaki hesaplama hata verdiyse false. */
      hesaplandi: boolean;
    }
  /** 401 oturum yok · 403 rol ya da izin yok */
  | { durum: 401 | 403 };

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

  const hesap = await bagimliliklar
    .hesapla(oturum.kullaniciId)
    .catch((): UyariYenilemeSonucu => ({ durum: "hata" }));
  if (hesap.durum === "yetkisiz") return { durum: 403 };

  const okuma = await bagimliliklar
    .oku()
    .catch((): UyariOkumasi => ({ durum: "hata" }));
  if (okuma.durum === "yetkisiz") return { durum: 403 };

  return {
    durum: 200,
    veri: okuma.durum === "tamam" ? okuma.veri : null,
    hesaplandi: hesap.durum === "tamam",
  };
}
