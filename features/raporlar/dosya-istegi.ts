import type { Gun } from "@/lib/devam";
import type { Program } from "@/lib/program-secimi";
import type { DosyaBicimi, RaporDosyasi } from "@/lib/rapor-dosyasi";
import type { Oturum } from "@/lib/yetki";

import { raporDosyasiModeli, raporIstegiSemasi } from "./dosya";
import { raporlarErisimi } from "./erisim";
import { DOSYA_OLUSTURULAMADI } from "./indirme";

// Raporlar · dosya indirme isteği · E9-T05. Sıra: rol → istek doğrulama →
// (raporu alan, verinin tarihi, programlar aynı anda) → model → dosya.
// Bağımlılıklar dışarıdan gelir; route (app/raporlar/dosya/route.ts) gerçek
// okumaları, testler sahtelerini verir. Dosya üretilemezse hata döner ve
// arşive kayıt eklenmez (arşiv E9-T06; kayıt ancak dosya üretildikten sonra
// eklenebilir).

export const ISTEK_GECERSIZ = "Rapor isteği geçersiz.";

export interface UretilenDosya {
  dosyaAdi: string;
  mimeTuru: string;
  baytlar: Uint8Array;
}

export interface DosyaIstegiBagimliliklari {
  oturum: Oturum;
  govde: unknown;
  simdi: Date;
  direktorAdiniOku(kullaniciId: string): Promise<string | null>;
  sunucuVerisiniOku(): Promise<{
    veriTarihi: Date | null;
    veriBaslangici: Gun | null;
    programlar: Program[];
  }>;
  uret(dosya: RaporDosyasi, bicim: DosyaBicimi): Promise<UretilenDosya>;
  /** Üretim hatasının kaydı (sunucu günlüğü); kişi verisi taşımaz. */
  hataKaydet(neden: string, hata: unknown): void;
}

export type DosyaIstegiSonucu =
  | { durum: 200; dosya: UretilenDosya }
  | { durum: 400 | 401 | 403 | 500; mesaj: string };

export async function raporDosyasiIstegi(
  b: DosyaIstegiBagimliliklari,
): Promise<DosyaIstegiSonucu> {
  if (b.oturum === null) {
    return { durum: 401, mesaj: "Bu işlem için giriş yapın." };
  }
  if (raporlarErisimi(b.oturum) !== 200) {
    return { durum: 403, mesaj: "403 Yetkisiz Erişim" };
  }

  const istek = raporIstegiSemasi.safeParse(b.govde);
  if (!istek.success) return { durum: 400, mesaj: ISTEK_GECERSIZ };

  try {
    const [direktorAdi, veri] = await Promise.all([
      b.direktorAdiniOku(b.oturum.kullaniciId),
      b.sunucuVerisiniOku(),
    ]);
    // Raporu alan üst bilgide zorunlu; adı okunamazsa dosya üretilmez.
    if (!direktorAdi) {
      b.hataKaydet("raporu alanın adı okunamadı", null);
      return { durum: 500, mesaj: DOSYA_OLUSTURULAMADI };
    }
    const model = raporDosyasiModeli(istek.data, {
      simdi: b.simdi,
      veriTarihi: veri.veriTarihi,
      veriBaslangici: veri.veriBaslangici,
      direktorAdi,
      programlar: veri.programlar,
    });
    if (model.durum === "gecersiz") {
      return { durum: 400, mesaj: ISTEK_GECERSIZ };
    }
    const dosya = await b.uret(model.dosya, istek.data.bicim);
    return { durum: 200, dosya };
  } catch (hata) {
    b.hataKaydet("dosya üretilemedi", hata);
    return { durum: 500, mesaj: DOSYA_OLUSTURULAMADI };
  }
}
