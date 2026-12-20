"use client";

import { useState } from "react";

import { ALT_BASLIK, BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import {
  gerideMi,
  haftalikArtis,
  PLANDA_ESIGI,
  yuzde,
  type SprintHaftasi,
  type SquadIlerlemesi,
} from "@/lib/sprint-squad-ilerlemesi";
import { formatGunAraligi } from "@/lib/tarih";

// Sprint ilerlemesi V1 (tuval, Sıla Aktaş 19.12 03.00): hafta (sprint)
// seçici, dört gösterge, squad kartları, geride / planda listeleri.

const RENK = [
  { zemin: "bg-chart-1", cizgi: "stroke-chart-1" },
  { zemin: "bg-chart-2", cizgi: "stroke-chart-2" },
  { zemin: "bg-chart-3", cizgi: "stroke-chart-3" },
  { zemin: "bg-chart-4", cizgi: "stroke-chart-4" },
  { zemin: "bg-chart-5", cizgi: "stroke-chart-5" },
  { zemin: "bg-chart-6", cizgi: "stroke-chart-6" },
] as const;
const renk = (i: number) => RENK[i % RENK.length];

const ESIK = Math.round(PLANDA_ESIGI * 100);
const BOS = "Veri yok";
const yuzdeMetni = (y: number | null) => (y === null ? BOS : `%${y}`);
const kod = (id: number) => String(id).padStart(2, "0");

export function SprintIlerlemesiGorunumu({
  haftalar,
  squadlar,
  varsayilan,
}: {
  haftalar: readonly SprintHaftasi[];
  squadlar: readonly SquadIlerlemesi[];
  varsayilan: number;
}) {
  const [w, setW] = useState(varsayilan);
  const toplam = squadlar.reduce((a, s) => a + s.toplam, 0);
  const tamam = squadlar.reduce((a, s) => a + s.tamamlanan[w], 0);
  const eksik = squadlar.reduce(
    (a, s) => a + Math.max(0, s.plan[w] - s.tamamlanan[w]),
    0,
  );
  const geride = squadlar
    .filter((s) => gerideMi(s, w))
    .sort(
      (a, b) => b.plan[w] - b.tamamlanan[w] - (a.plan[w] - a.tamamlanan[w]),
    );
  const planda = squadlar.filter((s) => !gerideMi(s, w));
  const enBuyuk = Math.max(
    1,
    ...squadlar.flatMap((s) =>
      haftalar.map((_, g) => haftalikArtis(s.plan, g)),
    ),
  );
  const gostergeler = [
    {
      ad: "Toplam iş",
      deger: String(toplam),
      birim: "iş",
      alt: `${squadlar.length} squad · epic kartları`,
    },
    {
      ad: "Tamamlanan",
      deger: String(tamam),
      birim: "iş",
      alt: `${yuzdeMetni(yuzde(tamam, toplam))} ilerleme`,
    },
    {
      ad: "Bekleyen",
      deger: String(toplam - tamam),
      birim: "iş",
      alt: `Plana göre ${eksik} iş eksik`,
    },
    {
      ad: "Geride olan squad",
      deger: String(geride.length),
      birim: `/ ${squadlar.length}`,
      alt: geride.length ? geride.map((s) => s.ad).join(", ") : "Hepsi planda",
    },
  ];

  return (
    <>
      <section
        aria-labelledby="hafta-secimi"
        className={`${KUTU} flex flex-col gap-3`}
      >
        <h2 id="hafta-secimi" className={BOLUM_BASLIGI}>
          {squadlar.length} squad · {toplam} iş · haftalık ilerleme
        </h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-2.5">
          {haftalar.map((h, g) => {
            const p = squadlar.reduce((a, s) => a + s.plan[g], 0);
            const d = squadlar.reduce((a, s) => a + s.tamamlanan[g], 0);
            return (
              <button
                key={h.id}
                type="button"
                aria-pressed={w === g}
                onClick={() => setW(g)}
                className={`flex flex-col items-start gap-0.5 border px-3.5 py-2.5 text-left transition-colors duration-200 motion-reduce:transition-none ${
                  w === g
                    ? "border-primary bg-nav-active"
                    : "border-border hover:bg-muted"
                }`}
              >
                <span className={ALT_BASLIK}>{h.ad}</span>
                <span className="text-body-sm text-muted-foreground tabular-nums">
                  {formatGunAraligi(h.baslangic, h.bitis)}
                </span>
                <span className="text-body-sm text-foreground tabular-nums">
                  {p === 0 ? BOS : `Tamamlanan ${d} · Plan ${p}`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-5 xl:grid-cols-4">
        {gostergeler.map((k) => (
          <section key={k.ad} className={`${KUTU} flex flex-col gap-1`}>
            <span className="text-body-sm text-muted-foreground">{k.ad}</span>
            <span className="font-heading text-heading-lg text-foreground tabular-nums">
              {k.deger}{" "}
              <span className="text-body-md text-muted-foreground">
                {k.birim}
              </span>
            </span>
            <span className="text-body-sm text-muted-foreground">{k.alt}</span>
          </section>
        ))}
      </div>

      <div className="grid gap-5 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid gap-5 lg:grid-cols-2">
          {squadlar.map((s, i) => (
            <SquadKarti
              key={s.id}
              s={s}
              i={i}
              w={w}
              haftalar={haftalar}
              enBuyuk={enBuyuk}
            />
          ))}
        </div>
        <div className="flex flex-col gap-5">
          <Liste
            baslik="Geride olan squadlar"
            aciklama={`Seçili haftanın planının %${ESIK}'ının altında kalanlar`}
            bos="Bu hafta geride kalan squad yok"
            squadlar={geride}
            w={w}
            geride
          />
          <Liste
            baslik="Planda olan squadlar"
            aciklama={`Seçili haftanın planının %${ESIK}'ına ulaşanlar`}
            bos="Bu hafta planda olan squad yok"
            squadlar={planda}
            w={w}
          />
        </div>
      </div>
    </>
  );
}

function Durum({ geride, metin }: { geride: boolean; metin: string }) {
  return (
    <span
      className={`shrink-0 px-2.5 py-0.5 text-body-sm font-medium text-foreground ${
        geride ? "bg-destructive-subtle" : "bg-success-subtle"
      }`}
    >
      {metin}
    </span>
  );
}

function SquadKarti({
  s,
  i,
  w,
  haftalar,
  enBuyuk,
}: {
  s: SquadIlerlemesi;
  i: number;
  w: number;
  haftalar: readonly SprintHaftasi[];
  enBuyuk: number;
}) {
  const geride = gerideMi(s, w);
  const fark = s.plan[w] - s.tamamlanan[w];
  const oran = yuzde(s.tamamlanan[w], s.toplam);
  return (
    <section
      aria-labelledby={`squad-${s.id}`}
      className={`${KUTU} flex min-w-0 flex-col gap-4`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-label text-muted-foreground">
            SQUAD {kod(s.id)}
          </span>
          <h2 id={`squad-${s.id}`} className={ALT_BASLIK}>
            {s.ad}
          </h2>
        </div>
        <Durum
          geride={geride}
          metin={geride ? `Geride · -${fark} iş` : "Planda"}
        />
      </div>
      <div className="flex items-center gap-5">
        <svg
          viewBox="0 0 100 100"
          className="size-28 shrink-0"
          role="img"
          aria-label={`${s.ad}: ${s.tamamlanan[w]} / ${s.toplam} iş tamamlandı`}
        >
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            strokeWidth="10"
            className="stroke-muted"
          />
          {oran !== null && (
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              strokeWidth="10"
              pathLength={100}
              strokeDasharray={`${oran} 100`}
              transform="rotate(-90 50 50)"
              className={renk(i).cizgi}
            />
          )}
          <text
            x="50"
            y="50"
            textAnchor="middle"
            className="fill-foreground font-heading text-heading-sm tabular-nums"
          >
            {yuzdeMetni(oran)}
          </text>
          <text
            x="50"
            y="64"
            textAnchor="middle"
            fontSize={8}
            className="fill-muted-foreground"
          >
            tamamlandı
          </text>
        </svg>
        <dl className="flex flex-1 flex-col gap-1.5 text-body-md text-foreground">
          {[
            ["Tamamlanan", s.tamamlanan[w]],
            ["Bekleyen", s.toplam - s.tamamlanan[w]],
            ["Toplam iş", s.toplam],
          ].map(([ad, deger]) => (
            <div key={ad} className="flex items-center gap-2">
              <dt className="text-muted-foreground">{ad}</dt>
              <dd className="ml-auto font-heading text-heading-sm tabular-nums">
                {deger}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-muted-foreground">
          <span className={ALT_BASLIK}>Haftalık iş</span>
          <span className="ml-auto flex items-center gap-1.5">
            <i aria-hidden="true" className="size-2.5 bg-muted" />
            Plan
          </span>
          <span className="flex items-center gap-1.5">
            <i aria-hidden="true" className={`size-2.5 ${renk(i).zemin}`} />
            Tamamlanan
          </span>
          <span className="flex items-center gap-1.5">
            <i aria-hidden="true" className="size-2.5 bg-destructive" />
            Geride
          </span>
        </div>
        <div className="flex h-28 items-end gap-2">
          {haftalar.map((h, g) => {
            const pv = haftalikArtis(s.plan, g);
            const dv = haftalikArtis(s.tamamlanan, g);
            const lt = dv < pv * PLANDA_ESIGI;
            return (
              <div
                key={h.id}
                className={`flex h-full min-w-0 flex-1 flex-col items-center gap-1 ${g > w ? "opacity-50" : ""}`}
              >
                <div className="relative flex w-full flex-1 items-end justify-center gap-0.5">
                  <i
                    title={`Plan: ${pv}`}
                    className="block w-1/3 bg-muted"
                    style={{ height: `${(pv / enBuyuk) * 100}%` }}
                  />
                  <i
                    title={`Tamamlanan: ${dv}`}
                    className={`block w-1/3 ${lt ? "bg-destructive" : renk(i).zemin}`}
                    style={{ height: `${(Math.max(0, dv) / enBuyuk) * 100}%` }}
                  />
                </div>
                <span
                  className={`text-label tabular-nums ${g === w ? "font-semibold text-foreground" : "text-muted-foreground"}`}
                >
                  {g + 1}. hf
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Liste({
  baslik,
  aciklama,
  bos,
  squadlar,
  w,
  geride = false,
}: {
  baslik: string;
  aciklama: string;
  bos: string;
  squadlar: readonly SquadIlerlemesi[];
  w: number;
  geride?: boolean;
}) {
  return (
    <section className={`${KUTU} flex flex-col gap-3`}>
      <div className="flex items-center gap-2">
        <h2 className={BOLUM_BASLIGI}>{baslik}</h2>
        <span className="ml-auto font-heading text-heading-sm tabular-nums">
          {squadlar.length}
        </span>
      </div>
      <p className="text-body-sm text-muted-foreground">{aciklama}</p>
      {squadlar.length === 0 ? (
        <p className="bg-muted px-3 py-2.5 text-body-md text-foreground">
          {bos}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {squadlar.map((s) => {
            const d = s.tamamlanan[w];
            const p = s.plan[w];
            return (
              <li
                key={s.id}
                className="flex flex-col gap-1.5 border-t border-border pt-3"
              >
                <div className="flex items-center gap-2">
                  <b className="font-heading text-heading-sm text-foreground">
                    {s.ad}
                  </b>
                  <span className="ml-auto">
                    <Durum
                      geride={geride}
                      metin={geride ? `-${p - d} iş` : "Planda"}
                    />
                  </span>
                </div>
                <div className="relative h-2 bg-muted" aria-hidden="true">
                  <i
                    className={`absolute inset-y-0 left-0 block ${geride ? "bg-destructive" : "bg-success"}`}
                    style={{ width: `${s.toplam ? (d / s.toplam) * 100 : 0}%` }}
                  />
                  <i
                    className="absolute inset-y-0 block w-0.5 bg-foreground"
                    style={{ left: `${s.toplam ? (p / s.toplam) * 100 : 0}%` }}
                  />
                </div>
                <div className="flex gap-4 text-body-sm text-muted-foreground tabular-nums">
                  <span>
                    Tamamlanan <b className="text-foreground">{d}</b>
                  </span>
                  <span>
                    Bekleyen <b className="text-foreground">{s.toplam - d}</b>
                  </span>
                  <span>
                    Plan <b className="text-foreground">{p}</b>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
