import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { gunlukOranlar } from "@/lib/gunluk-aktiflik-orani";
import { hedefGerceklesenVerisiniOku } from "@/lib/hedef-gerceklesen-oku";
import { ornekKatilimGirdisi } from "@/lib/ornek-program-verisi";
import { oturumuOku } from "@/lib/oturum";

import { ekipKarsilastirmaErisimi } from "@/features/ekip-haftalik-karsilastirma/erisim";
import { karsilastirmaVerisiniOku } from "@/features/ekip-haftalik-karsilastirma/veri";
import { etkinliklerErisimi } from "@/features/etkinlikler/erisim";
import { ornekTakvim } from "@/features/etkinlikler/ornek-takvim";
import { etkinliklerVerisiniOku } from "@/features/etkinlikler/veri";
import { gunlukAktiflikVerisiniOku } from "@/features/gunluk-aktiflik/veri";

import type { AylikRaporGirdisi } from "./model";

// Aylık raporun verisi: Direktörlük Özeti'nin ve Etkinlikler ekranının kendi
// okumaları (kullanıcının oturumuyla, RLS); yeni okuma yok. Okumalar aynı anda
// yapılır. Bir ekranın yetkisi yoksa ya da okuma başarısızsa o bölüm "Veri
// yok" der; öteki bölümler çalışır. Kişi düzeyi veri sunucuda kalır.
// Animasyon ve Yeni Medya'nın verisi örnektir (lib/ornek-program-verisi).

export type AylikRaporVerisi = Omit<AylikRaporGirdisi, "ay">;

export async function aylikRaporVerisiniOku(): Promise<AylikRaporVerisi> {
  const simdi = new Date();
  const bugun = istanbulGunu(simdi);
  const oturum = await oturumuOku();
  const etkinlikIzni = etkinliklerErisimi(oturum) === 200;
  const ekipIzni = ekipKarsilastirmaErisimi(oturum) === 200;

  const [aktiflik, urun, etkinlik, ekip] = await Promise.all([
    gunlukAktiflikVerisiniOku(),
    hedefGerceklesenVerisiniOku(),
    etkinlikIzni ? etkinliklerVerisiniOku() : null,
    ekipIzni ? karsilastirmaVerisiniOku() : null,
  ]);

  const etkinlikler =
    etkinlik !== null && etkinlik.durum === "tamam"
      ? etkinlik.etkinlikler
      : null;

  return {
    simdi,
    bugun,
    aktiflik: aktiflik.durum === "tamam" ? gunlukOranlar(aktiflik.girdi) : null,
    urun:
      urun.durum === "tamam" && urun.bolum.durum === "tamam"
        ? {
            gerceklesen: urun.bolum.gerceklesen,
            hedef: urun.bolum.hedef,
            hedefMetni: urun.bolum.hedefMetni,
            tamamlanmaYuzdesi: urun.bolum.tamamlanmaYuzdesi,
          }
        : null,
    etkinlikler,
    ornekEtkinlikler: ornekTakvim(etkinlikler ?? [], simdi),
    programlar: ekip && {
      yazilim: ekip,
      animasyon: ornekKatilimGirdisi("animasyon", ekip),
      yeni_medya: ornekKatilimGirdisi("yeni_medya", ekip),
    },
  };
}
