import { BaslikIpucu } from "@/components/BaslikIpucu";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import {
  direktorlukOzeti,
  topluSatirlariDogrula,
  type DirektorlukOzeti,
} from "@/lib/direktorluk-toplu";

import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";

import { direktorlukTopluErisimi } from "./erisim";
import { TopluOranlar } from "./TopluOranlar";
import { topluSatirlariOku } from "./veri";
import { SAYFA } from "@/components/gorunum";

/**
 * Direktörlük toplu katılım ekranı (T-23.1 · US-23). Rol sunucuda kontrol
 * edilir; yetkisi olmayan role ekran ve veri hiç render edilmez.
 * Görünümden gelen satırlar sıkı şemadan geçmeden ekrana ulaşmaz: kişiye ait
 * bir alan gelirse ekran veri yerine hata gösterir.
 */
export async function DirektorlukTopluEkrani() {
  const erisim = direktorlukTopluErisimi(await oturumuOku());

  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  // 182: grafikteki eşik çizgisi; okuma toplu okumayla aynı anda.
  const esikSozu = kritikEsigiOku();
  let ozet: DirektorlukOzeti | null = null;
  try {
    ozet = direktorlukOzeti(topluSatirlariDogrula(await topluSatirlariOku()));
  } catch (hata) {
    console.error(hata);
  }
  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const [sonGuncelleme, esik] = await Promise.all([
    okumaGuncellemesi("gunluk"),
    esikSozu,
  ]);

  return (
    <main className={SAYFA}>
      <header className="motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Toplu katılım"
          aciklama={[
            "Program geneli ve squad bazlı ortalama devam.",
            "Oranlar programın başından bugüne, ortak devam kuralıyla hesaplanır; kişi bazlı veri gösterilmez.",
          ]}
        />
      </header>

      <OrtakYenileme
        hata={ozet === null}
        sonGuncelleme={sonGuncelleme}
        kaynak="gunluk"
        bos={<IlkYuklemeHatasi metin="Program ve squad ortalamaları" />}
      >
        {ozet === null ? null : <TopluOranlar ozet={ozet} esik={esik} />}
      </OrtakYenileme>
    </main>
  );
}
