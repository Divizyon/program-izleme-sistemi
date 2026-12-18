import { BaslikIpucu } from "@/components/BaslikIpucu";
import { KUTU, SAYFA } from "@/components/gorunum";
import { oturumuOku } from "@/lib/oturum";

import { katilimciTumListesiErisimi } from "./erisim";

export const KATILIMCI_TUM_LISTESI_METINLERI = {
  baslik: "Katılımcı listesi",
  aciklama: "Programdaki katılımcıların listesi bu sayfada yer alacak.",
  bos: "Bu sayfa hazırlanıyor.",
} as const;

const M = KATILIMCI_TUM_LISTESI_METINLERI;

/**
 * Katılımcılar › Katılımcı listesi (tüm ekranlar düzeltmesi, Sıla, 19 Ara).
 * Menüdeki adla aynı başlıklı kendi sayfası; içi henüz boş. Rol sunucuda
 * kontrol edilir; yetkisi olmayan role sayfa render edilmez.
 */
export async function KatilimciTumListesiEkrani() {
  const erisim = katilimciTumListesiErisimi(await oturumuOku());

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
      <header className="flex flex-col gap-3 motion-safe:animate-belir">
        <BaslikIpucu baslik={M.baslik} aciklama={[M.aciklama]} />
      </header>
      <section className={`${KUTU} flex flex-col gap-2`}>
        <p className="text-body-md text-muted-foreground">{M.bos}</p>
      </section>
    </main>
  );
}
