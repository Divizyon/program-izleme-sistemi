import { BaslikIpucu } from "@/components/BaslikIpucu";
import type { AdresParametreleri } from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";

import { gunlukTaleplerErisimi } from "./erisim";
import { TALEP_METINLERI as M } from "./talep-sayilari";
import { TalepBolumu } from "./TalepBolumu";
import { SAYFA } from "@/components/gorunum";

/**
 * Günlük aktifliği'nin alt sekmesi: talep sayıları ve yanıt süresi (E4-T03 ·
 * US-5). Rol sunucuda kontrol edilir; yetkisiz hesaba bölüm render edilmez.
 */
export async function GunlukTaleplerEkrani({
  parametreler,
}: {
  parametreler: AdresParametreleri;
}) {
  const erisim = gunlukTaleplerErisimi(await oturumuOku());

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

  return (
    <main className={SAYFA}>
      <header className="motion-safe:animate-belir">
        <BaslikIpucu baslik={M.baslik} aciklama={[M.aciklama]} />
      </header>
      <TalepBolumu parametreler={parametreler} sira={1} baslikli={false} />
    </main>
  );
}
