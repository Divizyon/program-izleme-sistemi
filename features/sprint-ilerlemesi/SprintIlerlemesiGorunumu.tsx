"use client";

import { useState } from "react";

import { KUTU } from "@/components/gorunum";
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

// Tuvaldeki squad paleti (01–04 sırasıyla); hafta şeridi ve göstergeler de
// aynı dört rengi kullanır.
const RENK = [
  { zemin: "bg-squad-1", cizgi: "stroke-squad-1", kenar: "border-l-squad-1" },
  { zemin: "bg-squad-2", cizgi: "stroke-squad-2", kenar: "border-l-squad-2" },
  { zemin: "bg-squad-3", cizgi: "stroke-squad-3", kenar: "border-l-squad-3" },
  { zemin: "bg-squad-4", cizgi: "stroke-squad-4", kenar: "border-l-squad-4" },
] as const;
const renk = (i: number) => RENK[i % RENK.length];
/** Göstergelerin sol çizgisi (tuval sırası: toplam, tamamlanan, bekleyen, geride). */
const GOSTERGE_RENGI = [3, 0, 1, 2] as const;

const UST_ETIKET = "sp-ust";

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
        aria-label="Haftalar"
        className={`${KUTU} grid overflow-hidden p-0!`}
        style={{
          gridTemplateColumns: `200px repeat(${haftalar.length}, minmax(0, 1fr))`,
        }}
      >
        <div className="relative flex flex-col justify-center gap-1 border-r border-border px-5 py-4">
          <i
            aria-hidden="true"
            className="absolute inset-x-0 top-0 block h-1 origin-left bg-brand motion-safe:animate-cubuk-dol"
          />
          <span className={`${UST_ETIKET} text-foreground`}>
            {squadlar.length} squad
          </span>
          <span className="text-body-sm text-muted-foreground">
            {toplam} iş · haftalık ilerleme
          </span>
        </div>
        {haftalar.map((h, g) => {
          const p = squadlar.reduce((a, s) => a + s.plan[g], 0);
          const d = squadlar.reduce((a, s) => a + s.tamamlanan[g], 0);
          return (
            <button
              key={h.id}
              type="button"
              aria-pressed={w === g}
              onClick={() => setW(g)}
              className={`relative flex min-w-0 flex-col items-start gap-0.5 border-r border-border px-4 pt-4 pb-2.5 text-left transition-colors duration-150 last:border-r-0 motion-reduce:transition-none ${
                w === g ? "bg-menu-secili" : "hover:bg-muted"
              }`}
            >
              <i
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 block h-1 origin-left motion-safe:animate-cubuk-dol ${renk(g).zemin}`}
                style={{ animationDelay: `${g * 100}ms` }}
              />
              <span className="sp-hafta text-foreground">{h.ad}</span>
              <span className="text-body-sm font-semibold text-menu-secili-yazi tabular-nums">
                {formatGunAraligi(h.baslangic, h.bitis)}
              </span>
              <span className="sp-kucuk truncate text-muted-foreground tabular-nums">
                {p === 0 ? BOS : `Tamamlanan ${d} · Plan ${p}`}
              </span>
            </button>
          );
        })}
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {gostergeler.map((k, i) => (
          <section
            key={k.ad}
            aria-label={k.ad}
            className={`${KUTU} relative flex flex-col justify-center gap-0.5 overflow-hidden py-2.5! pr-4.5! pl-5.5!`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <i
              aria-hidden="true"
              className={`absolute inset-y-0 left-0 block w-1.5 ${renk(GOSTERGE_RENGI[i]).zemin}`}
            />
            <span className="sp-gosterge-ad text-muted-foreground">{k.ad}</span>
            <span className="sp-gosterge-deger text-foreground tabular-nums">
              {k.deger}
              <span className="ml-1.5 font-sans text-body-sm font-medium text-muted-foreground">
                {k.birim}
              </span>
            </span>
            <span className="truncate text-body-sm text-muted-foreground">
              {k.alt}
            </span>
          </section>
        ))}
      </div>

      <div className="grid gap-3 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-3 lg:grid-cols-2">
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
        <div className="flex flex-col gap-3">
          <Liste
            baslik="Geride olan squadlar"
            aciklama={`Seçili haftanın planının %${ESIK}'ının altında kalanlar`}
            bos="Bu hafta geride kalan squad yok"
            squadlar={geride}
            tum={squadlar}
            w={w}
            geride
          />
          <Liste
            baslik="Planda olan squadlar"
            aciklama={`Seçili haftanın planının %${ESIK}'ına ulaşanlar`}
            bos="Bu hafta planda olan squad yok"
            squadlar={planda}
            tum={squadlar}
            w={w}
          />
        </div>
      </div>
    </>
  );
}

/** Durum etiketi: geride siyah, planda krem (tuval). */
function Durum({ geride, metin }: { geride: boolean; metin: string }) {
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center px-2.5 text-body-sm font-semibold whitespace-nowrap ${
        geride
          ? "bg-foreground text-background"
          : "bg-menu-alt-secili text-menu-secili-yazi"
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
  const r = renk(i);
  return (
    <section
      aria-labelledby={`squad-${s.id}`}
      className={`${KUTU} flex min-w-0 flex-col gap-2 border-l-6 px-4.5! pt-3.5! pb-3! ${r.kenar}`}
      style={{ animationDelay: `${i * 90}ms` }}
    >
      <div className="flex items-start gap-2.5">
        <div className="flex min-w-0 flex-1 flex-col gap-px">
          <span className={`${UST_ETIKET} text-menu-secili-yazi`}>
            SQUAD {kod(s.id)}
          </span>
          <h2
            id={`squad-${s.id}`}
            className="sp-squad-ad truncate text-foreground"
          >
            {s.ad}
          </h2>
        </div>
        <Durum
          geride={geride}
          metin={geride ? `Geride · -${fark} iş` : "Planda"}
        />
      </div>
      <div className="flex items-center gap-4.5">
        <svg
          viewBox="0 0 120 120"
          className="size-28 shrink-0"
          role="img"
          aria-label={`${s.ad}: ${s.tamamlanan[w]} / ${s.toplam} iş tamamlandı`}
        >
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            strokeWidth="12"
            className="stroke-muted"
          />
          {oran !== null && (
            <circle
              key={w}
              cx="60"
              cy="60"
              r="48"
              fill="none"
              strokeWidth="12"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${oran} 100`}
              transform="rotate(-90 60 60)"
              className={`${r.cizgi} motion-safe:animate-halka-ciz`}
              style={{ animationDelay: `${i * 130 + 150}ms` }}
            />
          )}
          <text
            x="60"
            y="64"
            textAnchor="middle"
            fontSize="22"
            className="fill-foreground font-heading font-extrabold tabular-nums"
          >
            {yuzdeMetni(oran)}
          </text>
          <text
            x="60"
            y="80"
            textAnchor="middle"
            fontSize="9"
            className="fill-muted-foreground font-semibold"
          >
            tamamlandı
          </text>
        </svg>
        <dl className="flex min-w-0 flex-1 flex-col gap-2 text-body-sm text-foreground">
          {(
            [
              ["Tamamlanan", s.tamamlanan[w], r.zemin],
              ["Bekleyen", s.toplam - s.tamamlanan[w], "bg-squad-4"],
              ["Toplam iş", s.toplam, "bg-border"],
            ] as const
          ).map(([ad, deger, zemin], k) => (
            <div
              key={ad}
              className={`flex items-center gap-2 ${k === 2 ? "border-t border-border pt-2" : ""}`}
            >
              <i aria-hidden="true" className={`size-2.5 shrink-0 ${zemin}`} />
              <dt className="flex-1">{ad}</dt>
              <dd className="sp-sayi tabular-nums">{deger}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="sp-lejant mt-0.5 flex flex-wrap items-center gap-2.5 text-muted-foreground">
        <span className="flex-1 font-heading text-label font-bold text-foreground">
          Haftalık iş
        </span>
        <span className="flex items-center gap-1.5">
          <i aria-hidden="true" className="size-2.5 bg-border" />
          Plan
        </span>
        <span className="flex items-center gap-1.5">
          <i aria-hidden="true" className="size-2.5 bg-muted-foreground" />
          Tamamlanan
        </span>
        <span className="flex items-center gap-1.5">
          <i
            aria-hidden="true"
            className="geride-tarama size-2.5 bg-muted-foreground"
          />
          Geride
        </span>
      </div>
      <div
        className="grid h-28 gap-3 pt-1"
        style={{
          gridTemplateColumns: `repeat(${haftalar.length}, minmax(0, 1fr))`,
        }}
      >
        {haftalar.map((h, g) => {
          const pv = haftalikArtis(s.plan, g);
          const dv = haftalikArtis(s.tamamlanan, g);
          const lt = dv < pv * PLANDA_ESIGI;
          return (
            <div
              key={h.id}
              className={`flex min-h-0 flex-col gap-1 transition-opacity duration-200 ${g > w ? "opacity-30" : ""}`}
            >
              <div className="flex min-h-0 flex-1 items-end justify-center gap-1.5 border-b border-border">
                <i
                  title={`Plan: ${pv}`}
                  className="block w-5.5 origin-bottom bg-border motion-safe:animate-sutun-yuksel"
                  style={{
                    height: `${(pv / enBuyuk) * 100}%`,
                    animationDelay: `${g * 90 + 300}ms`,
                  }}
                />
                <i
                  title={`Tamamlanan: ${dv}`}
                  className={`relative block w-5.5 origin-bottom motion-safe:animate-sutun-yuksel ${r.zemin} ${lt ? "geride-tarama" : ""}`}
                  style={{
                    height: `${(Math.max(0, dv) / enBuyuk) * 100}%`,
                    animationDelay: `${g * 90 + 300}ms`,
                  }}
                >
                  {dv > 0 && (
                    <em className="absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2 sp-hf font-light text-foreground not-italic tabular-nums">
                      {dv}
                    </em>
                  )}
                </i>
              </div>
              <span
                className={`sp-hf text-center tabular-nums ${g === w ? "font-bold text-foreground" : "text-muted-foreground"}`}
              >
                {g + 1}. hf
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Liste({
  baslik,
  aciklama,
  bos,
  squadlar,
  tum,
  w,
  geride = false,
}: {
  baslik: string;
  aciklama: string;
  bos: string;
  squadlar: readonly SquadIlerlemesi[];
  tum: readonly SquadIlerlemesi[];
  w: number;
  geride?: boolean;
}) {
  return (
    <section aria-label={baslik} className={`${KUTU} flex flex-col gap-3`}>
      <div className="flex items-center gap-2.5">
        <h2 className="flex-1 font-heading text-heading-md font-bold text-foreground">
          {baslik}
        </h2>
        <span
          className={`inline-flex h-6 min-w-6 items-center justify-center px-1.5 sp-sayac ${
            geride && squadlar.length
              ? "bg-foreground text-background"
              : "bg-menu-alt-secili text-menu-secili-yazi"
          }`}
        >
          {squadlar.length}
        </span>
      </div>
      <p className="-mt-1.5 text-label text-muted-foreground">{aciklama}</p>
      {squadlar.length === 0 ? (
        <p className="border border-dashed border-border p-4 text-center text-body-sm text-muted-foreground">
          {bos}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {squadlar.map((s) => {
            const d = s.tamamlanan[w];
            const p = s.plan[w];
            const r = renk(tum.indexOf(s));
            return (
              <li
                key={s.id}
                className={`flex flex-col gap-2 border border-l-4 border-border bg-muted px-3 py-2.5 ${r.kenar}`}
              >
                <div className="flex items-center gap-2">
                  <b className="min-w-0 flex-1 truncate font-heading text-heading-sm font-bold text-foreground">
                    {s.ad}
                  </b>
                  <Durum
                    geride={geride}
                    metin={geride ? `-${p - d} iş` : "Planda"}
                  />
                </div>
                <div className="relative h-2.5 bg-card" aria-hidden="true">
                  <i
                    className={`absolute inset-y-0 left-0 block origin-left motion-safe:animate-cubuk-dol ${r.zemin}`}
                    style={{ width: `${s.toplam ? (d / s.toplam) * 100 : 0}%` }}
                  />
                  <i
                    className="absolute -inset-y-1 block w-0.5 bg-foreground"
                    style={{ left: `${s.toplam ? (p / s.toplam) * 100 : 0}%` }}
                  />
                </div>
                <div className="sp-kucuk flex gap-3 text-muted-foreground tabular-nums">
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
