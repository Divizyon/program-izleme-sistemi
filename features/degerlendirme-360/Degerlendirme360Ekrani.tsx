import { oturumuOku } from "@/lib/oturum";

import { Degerlendirme360Paneli } from "./Degerlendirme360Paneli";
import { degerlendirme360Bagimliliklari } from "./depo";
import { degerlendirmeyiOku } from "./okuma";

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
  const sonuc = await degerlendirmeyiOku({
    oturum: await oturumuOku(),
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

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">
          360° değerlendirme sonuçları
        </h1>
        <p className="text-body-md text-muted-foreground">
          Yalnızca yayımlanmış dönemler gösterilir. Dönem seçicide her sprint
          bir kez görünür; o sprintin bütün ekip dönemleri birlikte gelir.
          Sonuçlar 360° Değerlendirme uygulamasından okunur, Program
          İzleme&apos;ye kopyalanmaz; son hali için Yenile düğmesine basın.
        </p>
      </header>
      <Degerlendirme360Paneli
        ilkVeri={sonuc.durum === 200 ? sonuc.veri : null}
        ilkHata={
          sonuc.durum === 502
            ? "360° sonuçları okunamadı. Yenile'yi deneyin."
            : null
        }
      />
    </main>
  );
}
