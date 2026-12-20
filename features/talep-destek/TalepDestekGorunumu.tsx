"use client";

import { useState } from "react";

import { ALT_BASLIK, BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import type { Gun } from "@/lib/devam";
import {
  ekipToplamlari,
  haftalikTalepler,
  turaGoreSuz,
  type DestekTalebi,
  type TurSecimi,
} from "@/lib/talep-destek";
import { talepSayilariniHesapla } from "@/lib/talep-yanit-ortalamasi";

const TURLER: readonly [TurSecimi, string][] = [
  ["tumu", "Tümü"],
  ["oneri", "Öneri"],
  ["destek", "Destek"],
];

// Grafik alanı (tasarımdaki viewBox 1200 × 370).
const X0 = 46;
const X1 = 1170;
const YT = 30;
const YB = 330;

const haftaAdi = (g: Gun) =>
  new Date(`${g}T00:00:00Z`).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

type Nokta = readonly [number, number];

/** Tekdüze (monoton) kübik eğri: tasarımdaki çizgi; tepe noktasını aşmaz. */
function egri(p: readonly Nokta[]) {
  const n = p.length;
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(p[i + 1][0] - p[i][0]);
    m.push((p[i + 1][1] - p[i][1]) / dx[i]);
  }
  const t = Array<number>(n);
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++)
    t[i] =
      m[i - 1] * m[i] <= 0
        ? 0
        : (3 * (dx[i - 1] + dx[i])) /
          ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  return dx.map((d, i) => ({
    a: p[i],
    c1: [p[i][0] + d / 3, p[i][1] + (t[i] * d) / 3] as Nokta,
    c2: [p[i + 1][0] - d / 3, p[i + 1][1] - (t[i + 1] * d) / 3] as Nokta,
    b: p[i + 1],
  }));
}
const fq = (q: Nokta) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
const ileri = (s: ReturnType<typeof egri>) =>
  `M${fq(s[0].a)}${s.map((k) => ` C${fq(k.c1)} ${fq(k.c2)} ${fq(k.b)}`).join("")}`;
const geri = (s: ReturnType<typeof egri>) =>
  [...s]
    .reverse()
    .map((k) => ` C${fq(k.c2)} ${fq(k.c1)} ${fq(k.a)}`)
    .join("");

export function TalepDestekGorunumu({
  talepler,
  ekipler,
  bugun,
}: {
  talepler: readonly DestekTalebi[];
  ekipler: readonly string[];
  bugun: Gun;
}) {
  const [tur, setTur] = useState<TurSecimi>("tumu");
  const secili = turaGoreSuz(talepler, tur);
  const k = talepSayilariniHesapla(secili);
  const oran = k.gelen ? Math.round((k.yanitlanan / k.gelen) * 100) : null;
  const haftalar = haftalikTalepler(secili, bugun);
  const [sec, setSec] = useState(haftalar.length - 1);
  const ekipSatirlari = ekipToplamlari(secili, ekipler);
  const digerVar = talepler.some((t) => t.grup === "diger");

  const enCok = Math.max(4, ...haftalar.map((h) => h.gelen));
  const ust = Math.ceil(enCok * 1.2);
  const xs = haftalar.map(
    (_, i) => X0 + (i * (X1 - X0)) / (haftalar.length - 1),
  );
  const yv = (v: number) => YB - (v / ust) * (YB - YT);
  const S1 = egri(xs.map((x, i) => [x, yv(haftalar[i].gelen)] as const));
  const S2 = egri(xs.map((x, i) => [x, yv(haftalar[i].yanitlanan)] as const));
  const son = xs.length - 1;
  const bekYol = `${ileri(S1)} L${fq([xs[son], yv(haftalar[son].yanitlanan)])}${geri(S2)} Z`;
  const altYol = `${ileri(S2)} L${fq([X1, YB])} L${fq([X0, YB])} Z`;
  const gen = (X1 - X0) / son;
  const h = haftalar[sec];

  return (
    <>
      <div
        role="group"
        aria-label="Talep türü"
        className="flex w-fit gap-1 border border-border bg-muted p-1 motion-safe:animate-belir"
      >
        {TURLER.map(([kod, ad]) => (
          <button
            key={kod}
            type="button"
            aria-pressed={tur === kod}
            onClick={() => setTur(kod)}
            className={`px-4 py-1.5 text-body-md font-medium transition-colors duration-200 motion-reduce:transition-none ${
              tur === kod
                ? "bg-card text-foreground shadow-card"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {ad}
          </button>
        ))}
      </div>

      <section aria-label="Özet" className="grid gap-3 md:grid-cols-3">
        <div className={`${KUTU} flex flex-col gap-2`}>
          <span className="text-body-md font-semibold text-muted-foreground">
            Gelen talep
          </span>
          <b className="font-heading text-display text-foreground tabular-nums">
            {k.gelen}
          </b>
          <span className="text-body-sm text-muted-foreground">
            Geri alınan talep sayılmaz
          </span>
        </div>
        <div className={`${KUTU} flex flex-col gap-2`}>
          <span className="text-body-md font-semibold text-muted-foreground">
            Yanıtlanan
          </span>
          <b className="font-heading text-display text-foreground tabular-nums">
            {k.yanitlanan}
          </b>
          <span className="text-body-sm text-muted-foreground">
            {oran === null ? "Veri yok" : `Yanıt oranı %${oran}`} · ilk yanıtı
            olan
          </span>
        </div>
        <div className={`${KUTU} flex flex-col gap-2 bg-nav-active`}>
          <span className="flex items-center gap-2 text-body-md font-semibold text-foreground">
            <i aria-hidden="true" className="size-2 rounded-full bg-brand" />
            Bekleyen
          </span>
          <b className="font-heading text-display text-foreground tabular-nums">
            {k.bekleyen}
          </b>
          <span className="text-body-sm text-muted-foreground">
            Henüz ilk yanıtı yok
          </span>
        </div>
      </section>

      <section
        aria-labelledby="talep-haftalik"
        className={`${KUTU} flex flex-col gap-4`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="talep-haftalik" className={BOLUM_BASLIGI}>
            Haftalık gelen talepler
          </h2>
          <span className="text-body-sm text-muted-foreground">
            Son 8 hafta · toplam {haftalar.reduce((a, x) => a + x.gelen, 0)}
          </span>
        </div>
        <p className="text-body-md text-muted-foreground">
          Gelen ve yanıtlanan · aradaki açık alan bekleyen talepler
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-body-md text-muted-foreground">
          <span className="flex items-center gap-2">
            <svg width="22" height="6" viewBox="0 0 22 6" aria-hidden="true">
              <line
                x1="2"
                y1="3"
                x2="20"
                y2="3"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="stroke-chart-2"
              />
            </svg>
            Gelen
          </span>
          <span className="flex items-center gap-2">
            <svg width="22" height="6" viewBox="0 0 22 6" aria-hidden="true">
              <line
                x1="2"
                y1="3"
                x2="20"
                y2="3"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="5 4"
                className="stroke-chart-1"
              />
            </svg>
            Yanıtlanan
          </span>
          <span className="flex items-center gap-2">
            <i aria-hidden="true" className="size-3.5 bg-chart-1 opacity-35" />
            Bekleyen
          </span>
        </div>
        <svg
          viewBox="0 0 1200 370"
          className="block w-full overflow-visible"
          role="img"
          aria-label={`Son sekiz haftada gelen ve yanıtlanan talepler: ${haftalar
            .map(
              (x) =>
                `${haftaAdi(x.baslangic)} ${x.gelen} gelen, ${x.yanitlanan} yanıtlanan`,
            )
            .join("; ")}.`}
        >
          <defs>
            <linearGradient id="talep-alt" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0"
                className="[stop-color:var(--color-chart-1)] [stop-opacity:0.35]"
              />
              <stop
                offset="1"
                className="[stop-color:var(--color-chart-1)] [stop-opacity:0]"
              />
            </linearGradient>
          </defs>
          <line x1={X0} x2={X1} y1={YB} y2={YB} className="stroke-border" />
          <path d={altYol} fill="url(#talep-alt)" />
          <path d={bekYol} className="fill-chart-1 opacity-30" />
          <path
            d={ileri(S2)}
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="7 6"
            className="stroke-chart-1"
          />
          <path
            d={ileri(S1)}
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="stroke-chart-2"
          />
          {haftalar.map((x, i) => (
            <g
              key={x.baslangic}
              role="button"
              tabIndex={0}
              aria-pressed={i === sec}
              aria-label={`${haftaAdi(x.baslangic)} haftası`}
              onClick={() => setSec(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSec(i);
                }
              }}
              className="cursor-pointer"
            >
              <rect
                x={xs[i] - gen / 2}
                y="14"
                width={gen}
                height="326"
                fill="transparent"
              />
              <circle
                cx={xs[i]}
                cy={yv(x.gelen)}
                r={i === sec ? 8 : 6.5}
                strokeWidth="2.5"
                className="pointer-events-none fill-chart-2 stroke-card"
              />
              <circle
                cx={xs[i]}
                cy={yv(x.yanitlanan)}
                r={i === sec ? 8 : 6.5}
                strokeWidth="3"
                className="pointer-events-none fill-card stroke-chart-1"
              />
              <text
                x={xs[i]}
                y={yv(x.gelen) - 15}
                textAnchor="middle"
                fontSize="17"
                className="pointer-events-none fill-foreground font-heading font-extrabold"
              >
                {x.gelen}
              </text>
              <text
                x={xs[i]}
                y="358"
                textAnchor="middle"
                fontSize="12.5"
                className="pointer-events-none fill-muted-foreground"
              >
                {haftaAdi(x.baslangic)}
              </text>
            </g>
          ))}
        </svg>
        <p className="text-body-md text-muted-foreground" aria-live="polite">
          {haftaAdi(h.baslangic)} haftası · {h.gelen} gelen · {h.yanitlanan}{" "}
          yanıtlandı · {h.bekleyen} bekliyor
        </p>
      </section>

      <section
        aria-labelledby="talep-ekip"
        className={`${KUTU} flex flex-col gap-3`}
      >
        <h2 id="talep-ekip" className={ALT_BASLIK}>
          Ekiplere göre
        </h2>
        <table className="w-full text-body-md">
          <caption className="sr-only">Ekip başına talep sayıları</caption>
          <thead>
            <tr className="text-right text-body-sm text-muted-foreground">
              <th scope="col" className="py-2 text-left font-medium">
                Ekip
              </th>
              <th scope="col" className="py-2 font-medium">
                Gelen
              </th>
              <th scope="col" className="py-2 font-medium">
                Yanıtlanan
              </th>
              <th scope="col" className="py-2 font-medium">
                Bekleyen
              </th>
            </tr>
          </thead>
          <tbody>
            {ekipSatirlari.map((e) => (
              <tr
                key={e.ekip}
                className="border-t border-border text-right tabular-nums"
              >
                <th scope="row" className="py-2.5 text-left font-normal">
                  {e.ekip}
                </th>
                <td className="py-2.5">{e.gelen}</td>
                <td className="py-2.5">{e.yanitlanan}</td>
                <td className="py-2.5">{e.bekleyen}</td>
              </tr>
            ))}
            <tr className="border-t border-border text-right font-semibold tabular-nums">
              <th scope="row" className="py-2.5 text-left">
                Toplam
              </th>
              <td className="py-2.5">{k.gelen}</td>
              <td className="py-2.5">{k.yanitlanan}</td>
              <td className="py-2.5">{k.bekleyen}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <p className="text-body-sm text-muted-foreground">
        Talep açıldığı haftada ve talep sahibinin o gün üye olduğu program
        ekibinde sayılır; sahibi bir program ekibinde değilse
        &quot;Ekipsiz&quot;. Tür seçimi bütün sayıları süzer.
        {digerVar &&
          ' "Diğer" türündeki talepler yalnız Tümü\'de sayılır; Öneri ve Destek süzgecinde görünmez.'}
      </p>
    </>
  );
}
