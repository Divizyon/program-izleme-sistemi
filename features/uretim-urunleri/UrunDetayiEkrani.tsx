import Link from "next/link";

import { UstSeritBasligi } from "@/components/UstSeritBasligi";
import { Ikon } from "@/components/Ikon";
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
      {satirlar.map((s, i) => (
        <li
          key={s.id}
          style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}
          className="relative flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border py-3 ps-5 before:absolute before:start-0 before:top-1/2 before:size-2.5 before:-translate-y-1/2 before:bg-primary last:border-b-0 motion-safe:animate-belir"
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
              className="bg-muted px-2.5 py-0.5 text-body-sm text-foreground"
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
    <main className="flex flex-1 flex-col gap-5 p-6">
      <Link
        href="/uretim"
        className="inline-flex h-9 w-fit items-center gap-1.5 border border-border bg-card px-3.5 text-body-sm font-medium text-muted-foreground transition-[translate,background-color,color] duration-200 ease-out hover:-translate-y-px hover:bg-muted hover:text-foreground motion-reduce:transition-none"
      >
        ← Ürünler
      </Link>

      <OrtakYenileme
        hata={veri.durum === "hata"}
        sonGuncelleme={sonGuncelleme}
        kaynak="marketplace"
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
          <div className="flex flex-col gap-5">
            <header className="flex flex-col gap-3 motion-safe:animate-belir">
              {/* Sayfa başlığı üst şeritte (deneme/ui-ux). */}
              <UstSeritBasligi>
                <h1 className="font-heading text-heading-sm text-baslik">
                  {veri.urun.ad}
                </h1>
              </UstSeritBasligi>
              <p className="flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
                <span className="bg-muted px-2.5 py-0.5 text-body-sm">
                  Güncel seviye:{" "}
                  <span className="font-medium text-foreground">
                    {veri.urun.olgunlukAdi}
                  </span>
                </span>
                {veri.urun.baglanti && (
                  <>
                    <span aria-hidden="true">·</span>
                    <a
                      href={veri.urun.baglanti}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 bg-brand px-3.5 text-body-sm font-medium text-primary-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover motion-reduce:transition-none"
                    >
                      Marketplace sayfası
                      <span className="sr-only"> (yeni sekmede)</span>
                      <Ikon ad="ok" className="size-3.5" />
                    </a>
                  </>
                )}
              </p>
            </header>
            <section
              aria-labelledby="olgunluk-gecmisi"
              className="kart flex flex-col gap-3 border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
            >
              <h2
                id="olgunluk-gecmisi"
                className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:bg-baslik-cizgi"
              >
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
