"use client";

import { useState } from "react";

import { OrnekVeriEtiketi } from "@/components/OrnekVeriEtiketi";
import { DosyaYigini } from "@/components/DosyaYigini";
import { KUTU } from "@/components/gorunum";
import { Ikon } from "@/components/Ikon";
import { istanbulGunu } from "@/lib/devam";
import { turGrubuBilgisi } from "@/lib/etkinlik-turu";
import {
  etkinlikProgramlari,
  GELISIM_PROGRAMLARI,
  type GelisimProgrami,
} from "@/lib/gelisim-programi";
import { formatGun } from "@/lib/tarih";

import {
  ayBasligi,
  ayinEtkinlikleri,
  ayKaydir,
  etkinlikDurumu,
  etkinlikSirasi,
  planOzeti,
  type EkranEtkinligi,
  type PlanOzeti,
} from "./etkinlikler";
import type { OrnekEkranEtkinligi } from "./ornek-takvim";
import { TAKVIM_TURLERI, TakvimKareleri } from "./TakvimKareleri";

const YAKLASAN_SAYISI = 3;

/** Kart başlığı: çizgisiz (Direktörlük Özeti, PO tasarımı 21 Aralık). */
const KART_BASLIGI = "font-heading text-heading-md text-foreground";

const OK =
  "inline-flex size-8 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";

/**
 * Ana sayfa · Etkinlik takvimi ve planı (Dashboard V1; PO tasarımı, 21
 * Aralık). Sıkı ay takvimi: etkinliği olan gün türünün renginde kare ve tür
 * ikonları; gerçekleşen dolu, planlanan çerçeveli, kaydı olmayan kırmızı.
 * Güne tıklayınca o günün etkinlikleri alttaki listede, yoksa yaklaşanlar.
 * Takvim programlara ayrı üç dosyadır (z8r3feekvg); plan ve yaklaşanlar bütün
 * programlarındır.
 */
export function AnaSayfaTakvimi({
  etkinlikler,
  ornekler,
  simdiIlk,
}: {
  etkinlikler: readonly EkranEtkinligi[];
  /** Yalnız kendi programlarının takviminde; plan ve yaklaşanlara girmez. */
  ornekler: readonly OrnekEkranEtkinligi[];
  simdiIlk: string;
}) {
  const simdi = new Date(simdiIlk);
  const bugun = istanbulGunu(simdi);
  const buAy = ayKaydir(bugun, 0);
  const [ay, setAy] = useState(buAy);
  // Seçili gün, öndeki programın takvimindendir; dosya değişince kalkar.
  const [secim, setSecim] = useState<{
    gun: string;
    program: GelisimProgrami;
  } | null>(null);
  const seciliGun = secim?.gun ?? null;

  const ayinkiler = ayinEtkinlikleri(etkinlikler, ay);
  const plan = planOzeti(ayinkiler, simdi);
  const sirali = [...etkinlikler].sort(etkinlikSirasi);
  const programinkiler = (program: GelisimProgrami): EkranEtkinligi[] => [
    ...etkinlikler.filter((e) => etkinlikProgramlari(e.id).includes(program)),
    ...ornekler.filter((e) => e.programlar.includes(program)),
  ];
  const liste = secim
    ? programinkiler(secim.program)
        .filter((e) => e.gun === secim.gun)
        .sort(etkinlikSirasi)
    : sirali
        .filter((e) => etkinlikDurumu(e, simdi) !== "gerceklesti")
        .slice(0, YAKLASAN_SAYISI);

  return (
    <>
      <DosyaYigini
        etiket="Programların etkinlik takvimleri"
        dosyalar={GELISIM_PROGRAMLARI}
        degisince={() => setSecim(null)}
      >
        {(program) => {
          const { ad } = GELISIM_PROGRAMLARI.find((p) => p.kod === program)!;
          return (
            <section
              aria-label={`${ad} etkinlik takvimi`}
              className={`${KUTU} flex min-w-0 flex-col gap-3`}
            >
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  {/* tasarim-kurallari-yoksay: kartın üst etiketi kehribar (PO tasarımı, 21 Aralık). */}
                  <p className="text-label font-semibold tracking-wider text-kehribar uppercase">
                    {ad}
                    <OrnekVeriEtiketi program={program} />
                  </p>
                  <h2 className={`${KART_BASLIGI} mt-0.5`} aria-live="polite">
                    Etkinlik takvimi · {ayBasligi(ay)}
                  </h2>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    className={OK}
                    aria-label="Önceki ay"
                    onClick={() => setAy(ayKaydir(ay, -1))}
                  >
                    <span className="rotate-180">
                      <Ikon ad="asagi" className="size-4 -rotate-90" />
                    </span>
                  </button>
                  <button
                    type="button"
                    className={OK}
                    aria-label="Sonraki ay"
                    onClick={() => setAy(ayKaydir(ay, 1))}
                  >
                    <Ikon ad="asagi" className="size-4 -rotate-90" />
                  </button>
                </div>
              </div>

              <TakvimKareleri
                ay={ay}
                etkinlikler={ayinEtkinlikleri(programinkiler(program), ay)}
                simdi={simdi}
                bugun={bugun}
                seciliGun={seciliGun}
                gunSec={(gun) =>
                  setSecim(gun === seciliGun ? null : { gun, program })
                }
              />
            </section>
          );
        }}
      </DosyaYigini>

      <section
        aria-label="Plan ve yaklaşan etkinlikler"
        className={`${KUTU} flex flex-col gap-4`}
      >
        <PlanKarti
          ozet={plan}
          not={
            ay < buAy
              ? "Ay tamamlandı"
              : ay > buAy
                ? "Ay henüz başlamadı"
                : `${formatGun(bugun)} itibarıyla`
          }
        />

        <div
          role="group"
          aria-labelledby="etkinlik-listesi"
          className="flex flex-col gap-3 border-t border-border pt-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="etkinlik-listesi" className={KART_BASLIGI}>
              {seciliGun ? formatGun(seciliGun) : "Yaklaşan etkinlikler"}
            </h2>
            {seciliGun && (
              <button
                type="button"
                className="text-body-sm font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
                onClick={() => setSecim(null)}
              >
                Yaklaşanlar
              </button>
            )}
          </div>
          {liste.length === 0 ? (
            <p className="text-body-md text-muted-foreground">
              {seciliGun
                ? "Bu gün için planlanmış etkinlik yok."
                : "Yaklaşan etkinlik yok."}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {liste.map((e) => (
                <li
                  key={e.id}
                  className="flex items-center gap-3 rounded-md border border-border p-2"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border font-heading text-body-sm font-semibold text-foreground tabular-nums">
                    {Number(e.gun.slice(8))}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body-sm font-semibold text-foreground">
                      {e.ad}
                    </span>
                    <span className="flex items-center gap-1 text-label font-normal text-muted-foreground">
                      <span className="tabular-nums">{e.baslangicSaati}</span>
                      <span
                        aria-hidden="true"
                        className={`size-2 shrink-0 rounded-xs ${turGrubuBilgisi(e.turGrubu).zemin}`}
                      />
                      {TAKVIM_TURLERI[e.turGrubu].ad}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}

function PlanKarti({ ozet, not }: { ozet: PlanOzeti; not: string }) {
  const oran = ozet.planlanan ? (ozet.gerceklesen / ozet.planlanan) * 100 : 0;
  return (
    <div
      role="group"
      aria-labelledby="plan-karti"
      className="flex flex-col gap-3"
    >
      <h2 id="plan-karti" className={KART_BASLIGI}>
        Planlanan ve gerçekleşen
      </h2>
      {ozet.planlanan === 0 ? (
        <p className="text-body-md text-muted-foreground">Bu ay etkinlik yok</p>
      ) : (
        <div className="flex items-center gap-4">
          <svg
            viewBox="0 0 120 120"
            className="size-20 shrink-0 -rotate-90"
            role="img"
            aria-label={`Gerçekleşen ${ozet.gerceklesen}, planlanan ${ozet.planlanan}`}
          >
            <circle
              cx="60"
              cy="60"
              r="50"
              pathLength={100}
              fill="none"
              strokeWidth="14"
              className="stroke-muted"
            />
            <circle
              cx="60"
              cy="60"
              r="50"
              pathLength={100}
              fill="none"
              strokeWidth="14"
              strokeDasharray={`${oran} 100`}
              className="stroke-chart-1"
            />
            <text
              x="60"
              y="60"
              transform="rotate(90 60 60)"
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-foreground font-heading text-heading-lg font-semibold tabular-nums"
            >
              {ozet.gerceklesen}/{ozet.planlanan}
            </text>
          </svg>
          <dl className="flex min-w-0 flex-1 flex-col gap-1.5">
            {(
              [
                ["Gerçekleşen", ozet.gerceklesen, "bg-chart-1"],
                ["Planlanan", ozet.planlanan, "bg-muted"],
              ] as const
            ).map(([ad, deger, zemin]) => (
              <div key={ad} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`size-2.5 shrink-0 rounded-xs ${zemin}`}
                />
                <dt className="flex-1 text-body-sm text-foreground">{ad}</dt>
                <dd className="font-heading text-heading-md text-foreground tabular-nums">
                  {deger}
                </dd>
              </div>
            ))}
            <p className="text-label font-normal text-muted-foreground">
              {not}
            </p>
          </dl>
        </div>
      )}
    </div>
  );
}
