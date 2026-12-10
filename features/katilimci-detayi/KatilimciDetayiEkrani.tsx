import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";

import { katilimciDetayinaEris } from "./detay";

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  404: "Katılımcı bulunamadı.",
  503: "Erişim kaydı yazılamadığı için katılımcı bilgisi gösterilemiyor.",
} as const;

/**
 * Katılımcı detay ekranı (T-23.2). Rol sunucuda kontrol edilir; yetkisi
 * olmayan role ekran hiç render edilmez. Her açılış erişim kaydına yazılır.
 */
export async function KatilimciDetayiEkrani({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sonuc = await katilimciDetayinaEris({
    oturum: await oturumuOku(),
    katilimciId: id,
    depo: erisimKaydiDeposu,
  });

  if (sonuc.durum !== 200) {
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
        <h1 className="font-heading text-heading-lg">Katılımcı detayı</h1>
        <p className="text-body-md text-muted-foreground">
          Katılımcı: {sonuc.detay.katilimciId}
        </p>
      </header>
    </main>
  );
}
