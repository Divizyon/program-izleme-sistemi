import type { Gun } from "@/lib/devam";
import type { Program } from "@/lib/program-secimi";
import type { DosyaBicimi, RaporDosyasi } from "@/lib/rapor-dosyasi";
import type { Oturum } from "@/lib/yetki";

import type { ArsivKaydi } from "./depo";

import {
  raporDosyasiModeli,
  raporSecimiSemasi,
  type RaporSecimi,
} from "./dosya";
import { raporlarErisimi } from "./erisim";
import { raporIcerigi, type IcerikVerisi } from "./icerik";
import { ARSIVLENEMEDI, DOSYA_OLUSTURULAMADI } from "./indirme";

// Raporlar · dosya indirme isteği · E9-T05. Sıra: rol → istek doğrulama →
// (raporu alan, verinin tarihi, programlar ve raporun değerleri aynı anda) →
// içerik → model → iki biçim → arşiv → dosya. İstek yalnız seçimleri taşır;
// değerleri sunucu ekranın okuyucularıyla okur (E9-T06 ön şartı, Selçuk 17
// Aralık). Arşiv (E9-T06, US-9.3.1): indirilen biçim hangisi olursa olsun Excel
// ve PDF aynı modelden üretilip arşivlenir; arşivlenemezse dosya dönmez.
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
  /** Seçilen raporun değerleri, ekranın okuyucularıyla (icerik-oku.ts). */
  icerikVerisiniOku(secim: RaporSecimi): Promise<IcerikVerisi>;
  uret(dosya: RaporDosyasi, bicim: DosyaBicimi): Promise<UretilenDosya>;
  /** Raporu arşive yazar (depo.ts); yazamazsa hata fırlatır. */
  arsivle(kayit: ArsivKaydi): Promise<void>;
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

  const secim = raporSecimiSemasi.safeParse(b.govde);
  if (!secim.success) return { durum: 400, mesaj: ISTEK_GECERSIZ };

  try {
    const [direktorAdi, veri, okunan] = await Promise.all([
      b.direktorAdiniOku(b.oturum.kullaniciId),
      b.sunucuVerisiniOku(),
      b.icerikVerisiniOku(secim.data),
    ]);
    // Raporu alan üst bilgide zorunlu; adı okunamazsa dosya üretilmez.
    if (!direktorAdi) {
      b.hataKaydet("raporu alanın adı okunamadı", null);
      return { durum: 500, mesaj: DOSYA_OLUSTURULAMADI };
    }
    const icerik = raporIcerigi(secim.data, okunan, {
      simdi: b.simdi,
      veriTarihi: veri.veriTarihi,
    });
    if (icerik === null) return { durum: 400, mesaj: ISTEK_GECERSIZ };
    const model = raporDosyasiModeli(icerik, {
      simdi: b.simdi,
      veriTarihi: veri.veriTarihi,
      veriBaslangici: veri.veriBaslangici,
      direktorAdi,
      programlar: veri.programlar,
    });
    if (model.durum === "gecersiz") {
      return { durum: 400, mesaj: ISTEK_GECERSIZ };
    }
    // İki biçim aynı modelden: saklanan iki dosya indirilenle aynı değerleri taşır.
    const [xlsx, pdf] = await Promise.all([
      b.uret(model.dosya, "xlsx"),
      b.uret(model.dosya, "pdf"),
    ]);
    try {
      await b.arsivle({
        donem:
          secim.data.tur === "aylik"
            ? { tur: "aylik", ay: secim.data.ay }
            : { tur: "sprint", sprintId: Number(secim.data.sprint) },
        alanKisi: b.oturum.kullaniciId,
        alinmaAni: b.simdi,
        xlsx: xlsx.baytlar,
        pdf: pdf.baytlar,
      });
    } catch (hata) {
      b.hataKaydet("rapor arşive kaydedilemedi", hata);
      return { durum: 500, mesaj: ARSIVLENEMEDI };
    }
    return { durum: 200, dosya: secim.data.bicim === "xlsx" ? xlsx : pdf };
  } catch (hata) {
    b.hataKaydet("dosya üretilemedi", hata);
    return { durum: 500, mesaj: DOSYA_OLUSTURULAMADI };
  }
}
