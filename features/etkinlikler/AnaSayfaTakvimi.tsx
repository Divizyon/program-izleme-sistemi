"use client";

import { useState } from "react";

import { EtkinlikTuruEtiketi } from "@/components/EtkinlikTuruEtiketi";
import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import { Ikon } from "@/components/Ikon";
import { istanbulGunu } from "@/lib/devam";
import { ETKINLIK_TURU_GRUPLARI } from "@/lib/etkinlik-turu";
import { formatGun } from "@/lib/tarih";

import {
  ayBasligi,
  ayinEtkinlikleri,
  ayKaydir,
  etkinlikDurumu,
  etkinlikSirasi,
  planOzeti,
  type EkranEtkinligi,
} from "./etkinlikler";
import { EtkinlikTakvimi } from "./EtkinlikTakvimi";
import { PlanKarti } from "./V1Kartlari";

const OK =
  "inline-flex size-10 items-center justify-center border border-border bg-card text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";
const IKINCIL =
  "inline-flex h-10 items-center justify-center border border-border bg-card px-4 text-body-md font-medium text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";
const YAKLASAN_SAYISI = 3;

/**
 * Ana sayfa · Etkinlik takvimi ve planı (Dashboard V1). Etkinlikler
 * ekranının takvimi ve plan özeti; etkinliğe tıklayınca o günün etkinlikleri
 * sağdaki listede, yoksa yaklaşan etkinlikler.
 */
export function AnaSayfaTakvimi({
  etkinlikler,
  simdiIlk,
}: {
  etkinlikler: readonly EkranEtkinligi[];
  simdiIlk: string;
}) {
  const simdi = new Date(simdiIlk);
  const bugun = istanbulGunu(simdi);
  const buAy = ayKaydir(bugun, 0);
  const [ay, setAy] = useState(buAy);
  const [seciliGun, setSeciliGun] = useState<string | null>(null);

  const ayinkiler = ayinEtkinlikleri(etkinlikler, ay);
  const plan = planOzeti(ayinkiler, simdi);
  const sirali = [...etkinlikler].sort(etkinlikSirasi);
  const liste = seciliGun
    ? sirali.filter((e) => e.gun === seciliGun)
    : sirali
        .filter((e) => etkinlikDurumu(e, simdi) !== "gerceklesti")
        .slice(0, YAKLASAN_SAYISI);

  return (
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <section
        aria-label="Etkinlik takvimi"
        className={`${KUTU} flex min-w-0 flex-col gap-3`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className={BOLUM_BASLIGI} aria-live="polite">
              Etkinlik takvimi · {ayBasligi(ay)}
            </h2>
            <p className="mt-0.5 text-body-sm text-muted-foreground">
              Gerçekleşenler işaretli, ileri tarihliler kesik çizgili.
            </p>
          </div>
          <ul
            aria-label="Etkinlik türleri"
            className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-muted-foreground"
          >
            {ETKINLIK_TURU_GRUPLARI.map((g) => (
              <li key={g.kod} className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`size-2.5 shrink-0 ${g.zemin}`}
                />
                {g.ad}
              </li>
            ))}
          </ul>
          <div className="flex gap-1.5">
            <button
              type="button"
              className={OK}
              aria-label="Önceki ay"
              onClick={() => setAy(ayKaydir(ay, -1))}
            >
              <span className="rotate-180">
                <Ikon ad="ok" className="size-4" />
              </span>
            </button>
            <button
              type="button"
              className={OK}
              aria-label="Sonraki ay"
              onClick={() => setAy(ayKaydir(ay, 1))}
            >
              <Ikon ad="ok" className="size-4" />
            </button>
          </div>
          <button
            type="button"
            className={IKINCIL}
            onClick={() => {
              setAy(buAy);
              setSeciliGun(null);
            }}
          >
            Bugün
          </button>
        </div>
        <EtkinlikTakvimi
          ay={ay}
          etkinlikler={ayinkiler}
          simdi={simdi}
          bugun={bugun}
          seciliId={null}
          sec={(id) =>
            setSeciliGun(etkinlikler.find((e) => e.id === id)?.gun ?? null)
          }
        />
      </section>

      <div className="flex min-w-0 flex-col gap-4">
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
        <section
          aria-labelledby="etkinlik-listesi"
          className={`${KUTU} flex flex-col gap-3`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="etkinlik-listesi" className={BOLUM_BASLIGI}>
              {seciliGun ? formatGun(seciliGun) : "Yaklaşan etkinlikler"}
            </h2>
            {seciliGun && (
              <button
                type="button"
                className={IKINCIL}
                onClick={() => setSeciliGun(null)}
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
                  className="flex items-center gap-3 border border-border p-2.5"
                >
                  <span className="flex size-11 shrink-0 flex-col items-center justify-center border border-border">
                    <span className="font-heading text-heading-sm text-foreground tabular-nums">
                      {Number(e.gun.slice(8))}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-body-md font-medium text-foreground">
                      {e.ad}
                    </span>
                    <span className="text-body-sm text-muted-foreground">
                      {e.baslangicSaati} ·{" "}
                      <EtkinlikTuruEtiketi kod={e.turGrubu} />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
