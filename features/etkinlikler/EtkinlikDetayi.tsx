"use client";

import type { ReactNode } from "react";

import { Ikon } from "@/components/Ikon";

import { DurumRozeti } from "./DurumRozeti";
import {
  etkinlikDurumu,
  planlananZamanMetni,
  type EkranEtkinligi,
} from "./etkinlikler";
import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";

/**
 * Etkinlik detayı (US-10.1.1). Liste ve Takvim aynı paneli açar.
 *
 * Kayıt ve katılım sayıları T10.3'ün işi (kayıt/katılım sayma, oran ve
 * kesinleşme kuralları orada). Bu panel onlara `sayilar` ile yer ayırır;
 * T10.3 bileşenini buraya verir, panel değişmez.
 */
export function EtkinlikDetayi({
  etkinlik,
  simdi,
  kapat,
  sayilar,
  adListeleri,
  uyarilar,
}: {
  etkinlik: EkranEtkinligi;
  simdi: Date;
  kapat: () => void;
  /** T10.3: kayıt ve katılım sayıları. */
  sayilar?: ReactNode;
  /** E10-T04: kayıt olanlar ve katılanlar ad listeleri (yalnız detayda). */
  adListeleri?: ReactNode;
  /** E7-T05: açık uyarılar; uyarı izni yoksa verilmez. */
  uyarilar?: ReactNode;
}) {
  return (
    <aside
      aria-labelledby={`etkinlik-detay-${etkinlik.id}`}
      className={`${KUTU} flex flex-col gap-4`}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={`etkinlik-detay-${etkinlik.id}`} className={BOLUM_BASLIGI}>
          {etkinlik.ad}
        </h2>
        <button
          type="button"
          onClick={kapat}
          aria-label="Detayı kapat"
          className="inline-flex size-9 shrink-0 items-center justify-center border border-border bg-card text-muted-foreground transition-[translate,background-color,color] duration-200 ease-out hover:-translate-y-px hover:bg-muted hover:text-foreground motion-reduce:transition-none"
        >
          <Ikon ad="kapat" />
        </button>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 bg-krem p-3.5 text-body-md">
        <dt className="text-muted-foreground">Tür</dt>
        <dd>{etkinlik.turAdi}</dd>
        <dt className="text-muted-foreground">Planlanan</dt>
        <dd className="tabular-nums">{planlananZamanMetni(etkinlik)}</dd>
        <dt className="text-muted-foreground">Durum</dt>
        <dd>
          <DurumRozeti
            durum={etkinlikDurumu(etkinlik, simdi)}
            kayitYok={etkinlik.katilim === null}
          />
        </dd>
      </dl>
      <section
        aria-label="Kayıt ve katılım"
        className="flex flex-col gap-2 border-t border-border pt-4"
      >
        <h3 className="font-heading text-heading-sm text-foreground">
          Kayıt ve katılım
        </h3>
        {sayilar ?? (
          <p className="text-body-sm text-muted-foreground">
            Kayıt ve katılım sayıları henüz eklenmedi.
          </p>
        )}
      </section>
      {uyarilar ? (
        <section
          aria-label="Açık uyarılar"
          className="flex flex-col gap-2 border-t border-border pt-4"
        >
          <h3 className="font-heading text-heading-sm text-foreground">
            Açık uyarılar
          </h3>
          {uyarilar}
        </section>
      ) : null}
      {adListeleri ? (
        <section
          aria-label="Ad listeleri"
          className="flex flex-col gap-2 border-t border-border pt-4"
        >
          <h3 className="font-heading text-heading-sm text-foreground">
            Ad listeleri
          </h3>
          {adListeleri}
        </section>
      ) : null}
    </aside>
  );
}
