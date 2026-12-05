import { katilimciDetayinaEris } from "./detay";
import { erisimKaydiDeposu } from "./erisim-kaydi";
import { oturumuOku } from "./erisim";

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
    // Oturum altyapısı gelince getUser() ile bulunan kullanıcı.
    kullaniciId: null,
    katilimciId: id,
    depo: erisimKaydiDeposu,
  });

  if (sonuc.durum !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="text-heading-md text-destructive">
          {UYARILAR[sonuc.durum]}
        </p>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-heading-lg">Katılımcı detayı</h1>
        <p className="text-body-md text-muted-foreground">
          Katılımcı: {sonuc.detay.katilimciId}
        </p>
      </header>
    </main>
  );
}
