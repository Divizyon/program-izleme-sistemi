import { BaslikIpucu } from "@/components/BaslikIpucu";
import { KAYNAK_ULASILAMIYOR } from "@/lib/kaynak-uyarisi";
import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";

import { Degerlendirme360Paneli } from "./Degerlendirme360Paneli";
import { degerlendirme360Bagimliliklari } from "./depo";
import { ilerlemeyiHazirla } from "./ilerleme-erisimi";
import { ilerlemeIsaretleriniOku } from "@/lib/ilerleme-isareti-oku";
import { degerlendirmeyiOku } from "./okuma";
import { SAYFA } from "@/components/gorunum";

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  503: "Erişim kaydı yazılamadığı için 360° sonuçları gösterilemiyor.",
} as const;

/**
 * 360° değerlendirme sonuçları (T-3.3, US-3). Açılışta görünümler sunucuda
 * okunur; "Yenile" aynı okumayı tekrarlar. Rol ve izin sunucuda kontrol
 * edilir; yetkisi olmayana ekran hiç render edilmez.
 */
export async function Degerlendirme360Ekrani() {
  const oturum = await oturumuOku();
  const sonuc = await degerlendirmeyiOku({
    oturum,
    ...degerlendirme360Bagimliliklari,
  });

  if (sonuc.durum === 401 || sonuc.durum === 403 || sonuc.durum === 503) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {UYARILAR[sonuc.durum]}
        </p>
      </main>
    );
  }

  // E5-T07: işaretler (E5-T06) ve katılımcı adları için erişim kaydı.
  const ilerleme = await ilerlemeyiHazirla(await ilerlemeIsaretleriniOku(), {
    oturum,
    erisimDeposu: erisimKaydiDeposu,
  });

  return (
    <main className={SAYFA}>
      <header className="motion-safe:animate-belir">
        <BaslikIpucu
          baslik="360° değerlendirme sonuçları"
          aciklama={[
            "Yalnızca yayımlanmış dönemler gösterilir.",
            "Dönem seçicide her sprint bir kez görünür; o sprintin bütün ekip dönemleri birlikte gelir.",
            "Sonuçlar 360° Değerlendirme uygulamasından okunur, Program İzleme'ye kopyalanmaz; son hali için Yenile düğmesine basın.",
          ]}
        />
      </header>
      <Degerlendirme360Paneli
        ilkVeri={sonuc.durum === 200 ? sonuc.veri : null}
        ilkHata={
          sonuc.durum === 502
            ? `${KAYNAK_ULASILAMIYOR.degerlendirme} Yenile'yi deneyin.`
            : null
        }
        ilerleme={ilerleme}
      />
    </main>
  );
}
