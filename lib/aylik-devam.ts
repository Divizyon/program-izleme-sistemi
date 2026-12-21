import type { Ay } from "@/lib/aylik-degisim";
import {
  ekipEtkinlikDevami,
  oranHesapla,
  type EtkinlikDevamGirdisi,
  type Gun,
} from "@/lib/devam";
import { ekipKatilimcilari, type EkipUyeligi } from "@/lib/ekip-devam-girdisi";

// Bir takvim ayının program geneli devam oranı (E9-T02, US-9.1.2 AC-1).
//
// Kural yazılmaz, Katılım ekranının (/katilim, T-20.1) hesabı kullanılır:
//  - ekiplerin katılımcıları ekip özetindeki gibi (ekipKatilimcilari: bugün
//    ekipte olan, mentor olmayan üyeler),
//  - ekip sonucu lib/devam.ts · ekipEtkinlikDevami (etkinlik bazında; Katıldı
//    ve Online katıldı, Mazeretli ve Katılmadı katılmadı),
//  - program geneli = bütün ekiplerin Katıldı toplamı / payda toplamı
//    (toplu görünüm kuralı, docs/kurallar/direktorluk-toplu-gorunum.md);
//    ekip oranlarının ortalaması değil.
// Tek fark kapsam: yalnızca seçilen ayın etkinlikleri sayılır (ayın 1'i ile
// son günü, Europe/Istanbul; etkinliğin günü zaten Türkiye günüdür).
// İçinde bulunulan ayda bugünden sonraki etkinlikler gerçekleşmemiştir ve
// sayılmaz (ekipEtkinlikDevami'nin kuralı).

const AY = /^(\d{4})-(\d{2})$/;

/** Ayın ilk ve son günü: "2026-02" → 2026-02-01 … 2026-02-28. */
export function ayinGunleri(ay: Ay): { baslangic: Gun; bitis: Gun } {
  const m = AY.exec(ay);
  if (!m) throw new Error(`Geçersiz ay: ${ay}`);
  const yil = Number(m[1]);
  const a = Number(m[2]);
  if (a < 1 || a > 12) throw new Error(`Geçersiz ay: ${ay}`);
  // Date.UTC'de 0. gün bir önceki ayın son günüdür.
  const sonGun = new Date(Date.UTC(yil, a, 0)).getUTCDate();
  return {
    baslangic: `${m[1]}-${m[2]}-01`,
    bitis: `${m[1]}-${m[2]}-${String(sonGun).padStart(2, "0")}`,
  };
}

export interface AylikDevam {
  katildi: number;
  payda: number;
  /** 0–100; payda 0 ise null. */
  oran: number | null;
}

/**
 * Seçilen ayın program geneli devam oranı. Girdi Katılım ekranınınkiyle
 * aynıdır (devamGirdisiniKur, program kapsamı uygulanmış); burada yalnızca
 * etkinlikler aya daraltılır.
 */
export function aylikProgramDevami(
  uyelikler: readonly EkipUyeligi[],
  devam: EtkinlikDevamGirdisi,
  ay: Ay,
): AylikDevam {
  const { baslangic, bitis } = ayinGunleri(ay);
  const aydaki: EtkinlikDevamGirdisi = {
    ...devam,
    etkinlikler: devam.etkinlikler.filter(
      (e) => baslangic <= e.gun && e.gun <= bitis,
    ),
  };

  let katildi = 0;
  let payda = 0;
  for (const uyeler of ekipKatilimcilari(uyelikler, devam.bugun).values()) {
    const sonuc = ekipEtkinlikDevami(
      uyeler.map((u) => ({ ...u, aktif: true })),
      aydaki,
    );
    katildi += sonuc.katildi;
    payda += sonuc.payda;
  }
  return { katildi, payda, oran: oranHesapla(katildi, payda) };
}
