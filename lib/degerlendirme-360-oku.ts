import "server-only";

import { cache } from "react";

import {
  degerlendirmeyiOku,
  type OkumaSonucu,
} from "@/lib/degerlendirme-360/okuma";
import type { TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import type { YetkinlikEsigi } from "@/lib/ilerleme-isareti";
import { oturumuOku } from "@/lib/oturum";
import { degerlendirme360Bagimliliklari } from "@/lib/supabase/degerlendirme-360-deposu";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { yetkinlikEsikleriniOku } from "@/lib/yetkinlik-esigi-oku";

// 360° okumasının tek giriş noktası · A yolu A2 (Selçuk 15 ve 16 Aralık)
//
// 360 ekranı (E5-T07 paneli dahil) ile "ilerleme yok" işaretlerinin okuma ucu
// (lib/ilerleme-isareti-oku.ts: Program İlerlemesi E6-T05, E7-T03 uyarısı)
// aynı okumayı buradan alır; ikinci bir 360 okuması yok, kurallar tek yerde
// (lib/degerlendirme-360/okuma.ts · degerlendirmeyiOku).
//
// - Rol ve izin okumadan önce degerlendirmeyiOku'da kontrol edilir.
// - Görünümler (pizle_360_*) service_role ile, yalnız sunucuda
//   (lib/supabase/degerlendirme-360-deposu.ts).
// - Her okuma import_log'a bir satır yazar (source degerlendirme, mode
//   screen); yazım yanıttan sonra (lib/okuma-logu.ts · loguDene).
// - Eşikler kullanıcının oturumuyla (RLS), 360 okumasıyla aynı anda;
//   okunamazsa null (işaretler hesaplanmaz, varsayılana düşülmez; #253).
// - cache(): aynı istekte birden çok çağrı bir kez okur. İstekler arası
//   önbellek yok; kişi verisi paylaşılan önbelleğe girmez.

/**
 * Okumada gösterilen kişiler için erişim kaydı yazılır mı?
 *
 * - "ekran": 360 ekranı kişi düzeyi veriyi gösterir; gösterilen her kişi için
 *   kayıt yazılır, yazılamazsa 503 (veri gösterilmez).
 * - "isaret": yalnız işaret hesabı için; ekrana yalnız ekip düzeyi sayılar
 *   gider (docs/kurallar/dikkat-isaretleri.md), kişi gösterilmediği için
 *   erişim kaydı yazılmaz.
 * - "ornek": Animasyon ve Yeni Medya sayfaları örnek veri gösterir. Rol ve
 *   izin aynı yerde kontrol edilir, 360 görünümleri okunmaz; gerçek kişi
 *   gösterilmediği için erişim kaydı ve aktarım log'u yazılmaz.
 */
export type OkumaAmaci = "ekran" | "isaret" | "ornek";

export interface Degerlendirme360Okumasi {
  sonuc: OkumaSonucu;
  /** Okunamadıysa null. */
  esikler: YetkinlikEsigi[] | null;
}

/** İşaret okumasında kişi gösterilmez; erişim kaydı yazılmaz. */
const KAYIT_YOK: TopluErisimKaydiDeposu = {
  async ekleHepsi() {},
};

/** Okuma yapılmadan yalnız rol ve izin kontrolü çalışsın diye. */
const OKUMA_YOK = {
  oku: async () => ({ sonuclar: [], iliskiler: [], seviyeler: [] }),
  envanter: undefined,
  logYaz: async () => {},
};

export const degerlendirme360uOku = cache(
  async (amac: OkumaAmaci): Promise<Degerlendirme360Okumasi> => {
    const oturum = await oturumuOku();
    const [sonuc, esikler] = await Promise.all([
      degerlendirmeyiOku({
        oturum,
        ...degerlendirme360Bagimliliklari,
        ...(amac === "ornek" ? OKUMA_YOK : {}),
        erisimDeposu: amac === "ekran" ? erisimKaydiDeposu : KAYIT_YOK,
      }),
      amac === "ornek" ? null : yetkinlikEsikleriniOku().catch(() => null),
    ]);
    return { sonuc, esikler };
  },
);
