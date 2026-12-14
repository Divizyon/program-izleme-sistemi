import Link from "next/link";

import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";

import { urunDetayiErisimi } from "./erisim";
import {
  OLGUNLUK_GECMISI_METINLERI as M,
  olgunlukGecmisiSatirlari,
} from "./olgunluk-gecmisi";
import { URETIM_METINLERI } from "./urunler";
import { urunDetayiniOku, type UrunDetayiVerisi } from "./veri";

function Uyari({ metin }: { metin: string }) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <p
        role="alert"
        className="text-heading-md text-foreground nokta-destructive"
      >
        {metin}
      </p>
    </main>
  );
}

function OlgunlukGecmisi({
  gecmis,
}: {
  gecmis: Extract<UrunDetayiVerisi, { durum: "tamam" }>["gecmis"];
}) {
  if (gecmis.durum === "gorunum_yok") {
    return <p className="text-body-md text-muted-foreground">{M.veriYok}</p>;
  }
  if (gecmis.durum === "hata") {
    return (
      <p
        role="alert"
        className="text-body-md text-foreground nokta-destructive"
      >
        {M.okunamadi}
      </p>
    );
  }
  const satirlar = olgunlukGecmisiSatirlari(gecmis.gecisler);
  if (satirlar.length === 0) {
    return <p className="text-body-md text-muted-foreground">{M.bos}</p>;
  }
  return (
    <ol className="flex flex-col">
      {satirlar.map((s) => (
        <li
          key={s.id}
          className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border py-2"
        >
          <span className="w-24 text-body-sm text-muted-foreground tabular-nums">
            {s.tarihMetni}
          </span>
          <span className="text-body-md text-foreground">
            {s.gecisMetni}
            {s.gunMetni && (
              <span className="text-muted-foreground">, {s.gunMetni}</span>
            )}
          </span>
          {s.tahmini && (
            <span
              title={M.tahminiAciklama}
              className="rounded-sm bg-muted px-2 py-0.5 text-body-sm text-foreground"
            >
              {M.tahmini}
              <span className="sr-only">. {M.tahminiAciklama}</span>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

/**
 * Ürün detayı ve olgunluk geçmişi (E4-T06 · AC-09.1–09.4). Rol sunucuda
 * kontrol edilir; Direktörlük dışındaki girişe ekran ve veri render edilmez.
 * Detayda kişi yoktur: değişikliği yapan kişi okunmaz ve gösterilmez.
 */
export async function UrunDetayiEkrani({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const oturum = await oturumuOku();
  const erisim = urunDetayiErisimi(oturum);
  if (erisim === 401)
    return <Uyari metin="Bu ekranı görmek için giriş yapın." />;
  if (erisim !== 200) return <Uyari metin="403 Yetkisiz Erişim" />;

  const veri = await urunDetayiniOku(id);
  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const sonGuncelleme = await okumaGuncellemesi("marketplace");
  if (veri.durum === "yetkisiz") return <Uyari metin="403 Yetkisiz Erişim" />;

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <Link
        href="/uretim"
        className="text-body-sm text-muted-foreground hover:text-foreground"
      >
        ← Ürünler
      </Link>

      <OrtakYenileme
        hata={veri.durum === "hata"}
        sonGuncelleme={sonGuncelleme}
        kaynak="Marketplace"
        bos={<IlkYuklemeHatasi metin="Ürün" />}
      >
        {veri.durum === "gorunum_yok" ? (
          <p className="text-body-md text-muted-foreground">
            {URETIM_METINLERI.veriYok}
          </p>
        ) : veri.durum === "bulunamadi" ? (
          <p className="text-body-md text-muted-foreground">
            Ürün bulunamadı. Ürün listesinden bir ürün seçin.
          </p>
        ) : veri.durum === "tamam" ? (
          <div className="flex flex-col gap-4">
            <header className="flex flex-col gap-1">
              <h1 className="font-heading text-heading-lg">{veri.urun.ad}</h1>
              <p className="text-body-md text-muted-foreground">
                Güncel seviye: {veri.urun.olgunlukAdi}
                {veri.urun.baglanti && (
                  <>
                    {" · "}
                    <a
                      href={veri.urun.baglanti}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
                    >
                      Marketplace sayfası
                      <span className="sr-only"> (yeni sekmede)</span>
                    </a>
                  </>
                )}
              </p>
            </header>
            <section
              aria-labelledby="olgunluk-gecmisi"
              className="flex flex-col gap-2 rounded-md border border-border bg-card p-4"
            >
              <h2 id="olgunluk-gecmisi" className="text-heading-md">
                {M.baslik}
              </h2>
              <OlgunlukGecmisi gecmis={veri.gecmis} />
            </section>
          </div>
        ) : null}
      </OrtakYenileme>
    </main>
  );
}
