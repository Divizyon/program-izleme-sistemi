"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { Ikon } from "@/components/Ikon";

import { GorselGezgini } from "./GorselGezgini";
import {
  OLGUNLUK_GECMISI_METINLERI as G,
  type OlgunlukGecmisiSatiri,
} from "./olgunluk-gecmisi";
import { urunAlanlari, type UrunSatiri } from "./urunler";
import type { VitrinGecmisleri } from "./veri";

// Vitrin ayrıntı penceresi (V2 tasarımı): öndeki karta basınca kart dönüp
// büyür. Solda büyük görsel ve küçük resimler; sağda kategori, ad, platform ve
// etiketler, alanlar (ekip üyeleri dahil; liste okuması erişim kaydını yazar),
// Marketplace bağlantısı ve olgunluk geçmişi. Esc ya da arka plan kapatır.

/** Sağ sütundaki bölümlerin sırayla yükselme gecikmeleri (ms). */
const GECIKME = [240, 320, 400, 480];

const ODAKLANABILIR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function VitrinAyrintisi({
  urun: u,
  gecmisler,
  kapat,
}: {
  urun: UrunSatiri;
  gecmisler: VitrinGecmisleri;
  kapat: () => void;
}) {
  const [sira, setSira] = useState(0);
  const kapatDugmesi = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    kapatDugmesi.current?.focus();
  }, []);

  // Odak pencerede kalır; Esc kapatır.
  const tus = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      kapat();
      return;
    }
    if (e.key !== "Tab") return;
    const ogeler = [
      ...e.currentTarget.querySelectorAll<HTMLElement>(ODAKLANABILIR),
    ];
    const ilk = ogeler[0];
    const son = ogeler[ogeler.length - 1];
    if (e.shiftKey && document.activeElement === ilk) {
      e.preventDefault();
      son?.focus();
    } else if (!e.shiftKey && document.activeElement === son) {
      e.preventDefault();
      ilk?.focus();
    }
  };

  const gecmis =
    gecmisler.durum === "tamam" ? (gecmisler.satirlar[u.id] ?? []) : null;
  const yukselis = (i: number) => ({
    style: { animationDelay: `${GECIKME[Math.min(i, GECIKME.length - 1)]}ms` },
    className: "motion-safe:animate-vitrin-yuksel",
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Ayrıntıyı kapat"
        onClick={kapat}
        className="absolute inset-0 bg-siyah/45 motion-safe:animate-vitrin-sol"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={u.ad}
        onKeyDown={tus}
        className="vitrin-kose-24 relative flex max-h-full w-full max-w-205 flex-col overflow-y-auto border border-border bg-card shadow-md motion-safe:animate-vitrin-cevir md:h-155 md:flex-row md:overflow-hidden"
      >
        <button
          ref={kapatDugmesi}
          type="button"
          aria-label="Kapat"
          onClick={kapat}
          className="vitrin-hap absolute end-3.5 top-3.5 z-20 inline-flex size-11 items-center justify-center bg-secili text-heading-md text-secili-yazi transition-transform duration-300 hover:rotate-90 motion-reduce:transition-none"
        >
          <span aria-hidden="true">×</span>
        </button>

        <div className="flex shrink-0 flex-col gap-3 bg-muted p-5 md:w-95">
          <div className="vitrin-kose-16 overflow-hidden">
            <GorselGezgini
              ad={u.ad}
              gorseller={u.gorseller}
              boy="buyuk"
              oklar={false}
              sira={sira}
              siraDegisti={setSira}
            />
          </div>
          {u.gorseller.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {u.gorseller.map((g, i) => (
                <button
                  key={g}
                  type="button"
                  aria-label={
                    i === 0 ? "Kapak görselini göster" : `Galeri ${i} göster`
                  }
                  aria-pressed={i === sira}
                  onClick={() => setSira(i)}
                  className="vitrin-kose-10 relative h-13 w-18 overflow-hidden border-2 border-transparent bg-card transition-[translate,border-color] duration-200 hover:-translate-y-0.5 aria-pressed:border-brand motion-reduce:transition-none"
                >
                  <Image
                    src={g}
                    alt=""
                    fill
                    unoptimized
                    sizes="72px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4.5 p-7 md:overflow-y-auto">
          <div {...yukselis(0)}>
            <div className="flex flex-col gap-2.5 pe-12">
              {u.kategori && (
                <span className="vitrin-hap self-start bg-brand/20 px-3 py-1 text-body-sm font-medium text-foreground">
                  {u.kategori}
                </span>
              )}
              <h2 className="font-heading text-heading-lg font-extrabold text-foreground">
                {u.ad}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {u.platformlar.map((p) => (
                  <span
                    key={`p-${p}`}
                    className="vitrin-kose-8 border border-border bg-card px-2.5 py-1 text-body-sm font-medium text-foreground"
                  >
                    {p}
                  </span>
                ))}
                {u.teknolojiler.map((t) => (
                  <span
                    key={`t-${t}`}
                    className="vitrin-kose-8 border border-border bg-muted px-2.5 py-1 text-body-sm font-medium text-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <dl
            style={yukselis(1).style}
            className="flex flex-col gap-2 text-body-md motion-safe:animate-vitrin-yuksel"
          >
            {urunAlanlari(u).map(([ad, deger]) => (
              <div key={ad} className="flex gap-3">
                <dt className="w-28 shrink-0 text-muted-foreground">{ad}</dt>
                <dd className="min-w-0 font-medium text-foreground">{deger}</dd>
              </div>
            ))}
          </dl>

          {u.baglanti && (
            <div {...yukselis(2)}>
              <a
                href={u.baglanti}
                target="_blank"
                rel="noopener noreferrer"
                className="vitrin-kose-10 inline-flex h-12 items-center gap-2 bg-brand px-5.5 text-body-sm font-medium text-btn-text transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none"
              >
                Marketplace&apos;te aç
                <span className="sr-only"> (yeni sekmede)</span>
                <Ikon ad="ok" className="size-4" />
              </a>
            </div>
          )}

          <div {...yukselis(3)}>
            <div className="flex flex-col gap-3">
              <h3 className="font-heading text-heading-sm text-foreground">
                {G.baslik}
              </h3>
              <OlgunlukCizgisi gecmis={gecmis} durum={gecmisler.durum} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OlgunlukCizgisi({
  gecmis,
  durum,
}: {
  gecmis: readonly OlgunlukGecmisiSatiri[] | null;
  durum: VitrinGecmisleri["durum"];
}) {
  if (gecmis === null) {
    return (
      <p className="text-body-sm text-muted-foreground">
        {durum === "gorunum_yok" ? G.veriYok : G.okunamadi}
      </p>
    );
  }
  if (gecmis.length === 0) {
    return <p className="text-body-sm text-muted-foreground">{G.bos}</p>;
  }
  return (
    <ol className="relative flex flex-col gap-3.5 ps-7">
      <span
        aria-hidden="true"
        className="absolute start-2 top-1.5 bottom-1.5 w-0.5 origin-top bg-border motion-safe:animate-vitrin-ciz"
      />
      {gecmis.map((s, j) => {
        const son = j === gecmis.length - 1;
        return (
          <li key={s.id} className="relative flex flex-col gap-0.5">
            <span
              aria-hidden="true"
              style={{ animationDelay: `${700 + j * 160}ms` }}
              className={`absolute -start-6.5 top-0.5 size-3.5 rounded-full border-3 motion-safe:animate-vitrin-pat ${
                son
                  ? "border-brand bg-brand ring-4 ring-brand/20"
                  : "border-border bg-card"
              }`}
            />
            <span className="font-heading text-heading-sm text-foreground">
              {s.gecisMetni}
            </span>
            <span className="text-body-sm text-muted-foreground">
              {s.tarihMetni}
              {s.gunMetni && ` · ${s.gunMetni}`}
              {s.tahmini && ` · ${G.tahmini}`}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
