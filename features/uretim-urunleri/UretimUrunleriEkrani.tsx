import { BaslikIpucu } from "@/components/BaslikIpucu";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";

import { erisimKaydiYaz, uretimUrunleriErisimi } from "./erisim";
import { ProgramUrunleriPanosu } from "./ProgramUrunleriPanosu";
import { URETIM_METINLERI } from "./urunler";
import { uretimUrunleriniOku } from "./veri";
import { SAYFA } from "@/components/gorunum";

const KAYIT_YAZILAMADI =
  "Erişim kaydı yazılamadığı için ürünler gösterilemiyor.";

/** Sayfa başlığı ve açıklaması; ekran ve iskeleti ortak. */
export const URUNLER_BASLIGI = {
  baslik: "Ürünler",
  aciklama: [
    "Gelişim programlarına (Yazılım, Animasyon, Yeni Medya) göre ürünler: kategorileri ve Marketplace'teki olgunluk seviyeleri. Kutu alanı ürün sayısıyla orantılı.",
    "Dönem seçimi kümülatiftir: seçilen döneme kadar başlayan bütün ürünler. Dönemi ya da programı olmayan ürün gösterilmez.",
  ],
} as const;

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
 * Üretim görünümü: ürün listesi ve olgunluk dağılımı (E4-T04 · US-6, US-7),
 * sprint bazında ürün çıktısı (E4-T05 · US-8).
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
  // Olgunluk geçmişi (vitrin penceresi) ürünlerle aynı anda okunur.
  const [veri] = await Promise.all([
    uretimUrunleriniOku((katilimcilar) =>
      erisimKaydiYaz({
        kullaniciId: oturum.kullaniciId,
        katilimcilar,
        depo: erisimKaydiDeposu,
        zaman: new Date(),
      }),
    ),
  ]);
  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const sonGuncelleme = await okumaGuncellemesi("marketplace");
  if (veri.durum === "yetkisiz") return <Yetkisiz kod={403} />;

  if (veri.durum === "tamam" && !veri.erisimKaydiYazildi) {
    return <Yetkisiz kod={503} />;
  }

  return (
    <main className={SAYFA}>
      {veri.durum !== "tamam" && (
        <header className="motion-safe:animate-belir">
          <BaslikIpucu {...URUNLER_BASLIGI} />
        </header>
      )}
      <OrtakYenileme
        hata={veri.durum === "hata"}
        sonGuncelleme={sonGuncelleme}
        kaynak="marketplace"
        bos={<IlkYuklemeHatasi metin="Ürünler" />}
      >
        {veri.durum === "gorunum_yok" ? (
          <p className="text-body-md text-muted-foreground">
            {URETIM_METINLERI.veriYok}
          </p>
        ) : veri.durum === "tamam" ? (
          // Esad, 22 Ara: Sıla Aktaş'ın "Ürünler · program, kategori ve
          // olgunluk" tuvali Sprint ürünleri V8'in yerine geçti (V8, vitrin,
          // olgunluk dağılımı ve sprint çıktısının kodu duruyor).
          <ProgramUrunleriPanosu
            urunler={veri.programUrunleri}
            baslik={<BaslikIpucu {...URUNLER_BASLIGI} />}
          />
        ) : null}
      </OrtakYenileme>
    </main>
  );
}
