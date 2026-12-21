"use client";

import { useState } from "react";

import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import { KayanSecim } from "@/components/KayanSecim";
import {
  ILK_HUCRE,
  ILK_HUCRE_ICERIK,
  SATIR,
  TABLO_BASLIK,
} from "@/components/tablo";
import { turGrubuBilgisi } from "@/lib/etkinlik-turu";

import {
  DOKUM_DURUMLARI,
  type DokumSatiri,
  type EtkinlikDokumDurumu,
} from "./model";

const SEKME = (secili: boolean) =>
  `inline-flex h-8 items-center px-3 text-body-sm font-medium whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none ${
    secili
      ? "font-semibold text-secili-yazi"
      : "text-muted-foreground hover:text-foreground"
  }`;

/** Durum rengi yalnız noktada ve %16 tonlu zeminde; yazı text rengindedir. */
export const DURUM_ROZETI: Record<EtkinlikDokumDurumu, string> = {
  gerceklesti: "bg-success-subtle nokta-success",
  planlandi: "bg-muted nokta-notr",
  kayit_yok: "bg-warning-subtle nokta-warning",
};

/**
 * Aylık rapor · Etkinlik dökümü: ayın etkinlikleri tarih sırasıyla; durum
 * süzgeci tarayıcıda çalışır (veri sunucudan bir kez gelir).
 */
export function EtkinlikDokumu({ satirlar }: { satirlar: DokumSatiri[] }) {
  const [suzgec, setSuzgec] = useState<EtkinlikDokumDurumu | null>(null);
  const liste =
    suzgec === null ? satirlar : satirlar.filter((s) => s.durum === suzgec);
  const sekmeler: { kod: EtkinlikDokumDurumu | null; ad: string }[] = [
    { kod: null, ad: "Tümü" },
    ...DOKUM_DURUMLARI,
  ];

  return (
    <section
      aria-labelledby="etkinlik-dokumu"
      // Geniş ekranda yüksekliği satırdaki öteki kartlar belirler (h-0 +
      // min-h-full); sığmayan satırlar kutunun içinde kaydırılır.
      className={`${KUTU} flex min-w-0 flex-col gap-3 xl:h-0 xl:min-h-full print:h-auto`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 grow">
          <h2 id="etkinlik-dokumu" className={BOLUM_BASLIGI}>
            Etkinlik dökümü
          </h2>
          <p className="mt-1 text-body-sm text-muted-foreground">
            {liste.length} etkinlik
          </p>
        </div>
        <KayanSecim
          as="div"
          role="group"
          aria-label="Durum süzgeci"
          className="inline-flex w-fit flex-wrap items-center gap-1 bg-muted p-1"
        >
          {sekmeler.map((s) => (
            <button
              key={s.ad}
              type="button"
              aria-pressed={suzgec === s.kod}
              onClick={() => setSuzgec(s.kod)}
              className={SEKME(suzgec === s.kod)}
            >
              {s.ad}
            </button>
          ))}
        </KayanSecim>
      </div>

      {liste.length === 0 ? (
        <p className="py-6 text-body-md text-muted-foreground">
          {satirlar.length === 0
            ? "Bu ay planlanan etkinlik yok."
            : "Bu durumda etkinlik yok."}
        </p>
      ) : (
        <div
          // Fare üzerindeyken tekerlekle, odaktayken ok tuşlarıyla kayar.
          tabIndex={0}
          role="region"
          aria-label="Etkinlik listesi"
          className="max-h-96 min-h-0 flex-1 overflow-auto overscroll-contain xl:max-h-none print:max-h-none print:overflow-visible"
        >
          <table className="w-full text-body-md">
            <thead>
              <tr className="sticky top-0 z-10 bg-krem text-start">
                <th scope="col" className={`${TABLO_BASLIK} text-start`}>
                  Tarih
                </th>
                <th scope="col" className={`${TABLO_BASLIK} text-start`}>
                  Saat
                </th>
                <th scope="col" className={`${TABLO_BASLIK} text-start`}>
                  Etkinlik
                </th>
                <th scope="col" className={`${TABLO_BASLIK} text-start`}>
                  Durum
                </th>
              </tr>
            </thead>
            <tbody>
              {liste.map((s) => {
                const tur = turGrubuBilgisi(s.turGrubu);
                const durum = DOKUM_DURUMLARI.find((d) => d.kod === s.durum)!;
                return (
                  <tr key={s.id} className={`${SATIR} border-b border-border`}>
                    <td
                      className={`${ILK_HUCRE} px-3 py-2.5 whitespace-nowrap`}
                    >
                      <span
                        className={`block font-semibold text-foreground ${ILK_HUCRE_ICERIK}`}
                      >
                        {s.gun}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground tabular-nums">
                      {s.saat}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className="flex min-w-0 items-center gap-2"
                        title={tur.ad}
                      >
                        <span
                          aria-hidden="true"
                          className={`size-2.5 shrink-0 ${tur.zemin}`}
                        />
                        <span className="sr-only">{tur.ad}: </span>
                        {s.ad}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 text-body-sm font-medium text-foreground ${DURUM_ROZETI[s.durum]}`}
                      >
                        {durum.ad}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
