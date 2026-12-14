import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";

import { erisimKaydiYaz, uretimUrunleriErisimi } from "./erisim";
import { UrunGorunumu } from "./UrunGorunumu";
import { URETIM_METINLERI } from "./urunler";
import { uretimUrunleriniOku } from "./veri";

const KAYIT_YAZILAMADI =
  "Erişim kaydı yazılamadığı için ürünler gösterilemiyor.";

function Yetkisiz({ kod }: { kod: 401 | 403 | 404 | 503 }) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <p
        role="alert"
        className="text-heading-md text-foreground nokta-destructive"
      >
        {kod === 401
          ? "Bu ekranı görmek için giriş yapın."
          : kod === 503
            ? KAYIT_YAZILAMADI
            : "403 Yetkisiz Erişim"}
      </p>
    </main>
  );
}

/**
 * Üretim görünümü: ürün listesi ve olgunluk dağılımı (E4-T04 · US-6, US-7).
 * Rol sunucuda kontrol edilir; Direktörlük dışındaki girişe ekran ve veri
 * render edilmez. Okuma başarısızsa son başarılı liste OrtakYenileme ile
 * ekranda kalır.
 */
export async function UretimUrunleriEkrani() {
  const oturum = await oturumuOku();
  const erisim = uretimUrunleriErisimi(oturum);
  if (erisim !== 200 || oturum === null) {
    return <Yetkisiz kod={erisim === 200 ? 401 : erisim} />;
  }

  // Kural 5: ekip üyelerinin adları gösterilmeden önce erişim kaydı yazılır;
  // kayıt adlarla aynı anda yürür (Performans 7), yazılamazsa ürünler
  // gösterilmez.
  const veri = await uretimUrunleriniOku((katilimcilar) =>
    erisimKaydiYaz({
      kullaniciId: oturum.kullaniciId,
      katilimcilar,
      depo: erisimKaydiDeposu,
      zaman: new Date(),
    }),
  );
  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const sonGuncelleme = await okumaGuncellemesi("marketplace");
  if (veri.durum === "yetkisiz") return <Yetkisiz kod={403} />;

  if (veri.durum === "tamam" && !veri.erisimKaydiYazildi) {
    return <Yetkisiz kod={503} />;
  }

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Ürünler</h1>
        <p className="text-body-md text-muted-foreground">
          Marketplace&apos;te yayımlanan ürünler, ekip ve sprint bilgisiyle.
          Arşivlenmiş ürünler &quot;Arşivlendi&quot; filtresiyle görünür;
          taslaklar gösterilmez.
        </p>
      </header>

      <OrtakYenileme
        hata={veri.durum === "hata"}
        sonGuncelleme={sonGuncelleme}
        kaynak="Marketplace"
        bos={<IlkYuklemeHatasi metin="Ürünler" />}
      >
        {veri.durum === "gorunum_yok" ? (
          <p className="text-body-md text-muted-foreground">
            {URETIM_METINLERI.veriYok}
          </p>
        ) : veri.durum === "tamam" ? (
          <UrunGorunumu urunler={veri.urunler} sprintler={veri.sprintler} />
        ) : null}
      </OrtakYenileme>
    </main>
  );
}
