"use client";

import { useState } from "react";

import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { KayanSecim } from "@/components/KayanSecim";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import type { SonGuncellemeVerisi } from "@/lib/son-guncelleme";

import type { Esik, TrendModeli } from "./agac";
import { DevamTrendi, TREND_METINLERI, type TrendSekmesi } from "./DevamTrendi";

/**
 * Devam trendi kartı (196, tasarım: PO-S Katılımcılar V2.1): üst satırda solda
 * Haftalık / Sprint sekmeleri, sağda "Son başarılı güncelleme"
 * (Yenile düğmesi Esad'ın kararıyla kaldırıldı; ortak components/OrtakYenileme); altında grafik ve liste.
 */
export function DevamTrendiKarti({
  trend,
  esik,
  hata,
  sonGuncelleme,
}: {
  trend: TrendModeli;
  esik: Esik;
  hata: boolean;
  sonGuncelleme: SonGuncellemeVerisi;
}) {
  const [sekme, setSekme] = useState<TrendSekmesi>("haftalik");
  return (
    <OrtakYenileme
      hata={hata}
      sonGuncelleme={sonGuncelleme}
      kaynak="gunluk"
      yenileDugmesi={false}
      bos={<IlkYuklemeHatasi metin="Devam trendi" />}
      basta={
        <KayanSecim
          aria-label="Devam trendi görünümü"
          className="inline-flex w-fit items-center gap-1 rounded-md bg-muted p-1"
        >
          {(["haftalik", "sprint"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sekme === s}
              onClick={() => setSekme(s)}
              className={`inline-flex h-10 items-center rounded-md px-4 text-body-md font-semibold whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none ${
                sekme === s
                  ? "bg-secili text-secili-yazi"
                  : "text-muted-foreground hover:bg-card/60"
              }`}
            >
              {TREND_METINLERI[s]}
            </button>
          ))}
        </KayanSecim>
      }
    >
      {hata ? null : (
        <DevamTrendi key={sekme} trend={trend} esik={esik} sekme={sekme} />
      )}
    </OrtakYenileme>
  );
}
