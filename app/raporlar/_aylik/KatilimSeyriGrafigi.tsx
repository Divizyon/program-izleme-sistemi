"use client";

import { useRef, useState } from "react";

import { formatOran } from "@/lib/devam";

import { PROGRAM_RENGI } from "./grafikler";
import type { AylikRaporModeli } from "./model";

// Katılım seyri. Fare bir programın çizgisine ya da noktasına gelince o
// program öne çıkar, öbürleri soluklaşır; imlecin yanında programın adı
// (noktadaysa haftası ve oranı) yazar (Sıla Aktaş, 22 Aralık). Ekiplerin yerine
// programlar 23 Aralık'ta geldi.
// Değerlerin tamamı aria-label ile okunur.

const G = 640;
const X0 = 60;
const X1 = 610;
const Y0 = 20;
const Y1 = 180;

/** Değeri olan noktalardan çizgi; boş noktada çizgi kesilir. */
function yol(
  oranlar: readonly (number | null)[],
  x: (i: number) => number,
  y: (v: number) => number,
) {
  let d = "";
  let kopuk = true;
  oranlar.forEach((v, i) => {
    if (v === null) {
      kopuk = true;
      return;
    }
    d += `${kopuk ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)} `;
    kopuk = false;
  });
  return d.trim();
}

interface Ipucu {
  program: number;
  /** Noktanın üzerindeyse hafta sırası. */
  hafta: number | null;
  sol: number;
  ust: number;
}

export function KatilimSeyriGrafigi({
  seyir,
}: {
  seyir: NonNullable<AylikRaporModeli["seyir"]>;
}) {
  const kutu = useRef<HTMLDivElement>(null);
  const [ipucu, setIpucu] = useState<Ipucu | null>(null);

  const n = seyir.etiketler.length;
  const degerler = [
    ...seyir.ortalama,
    ...seyir.programlar.flatMap((e) => e.oranlar),
  ].filter((v): v is number => v !== null);
  // Alt sınır verinin altındaki ilk 10'luk; en çok 0.
  const alt = Math.max(
    0,
    Math.floor((Math.min(...degerler, 100) - 5) / 10) * 10,
  );
  const ust = 100;
  const x = (i: number) =>
    n <= 1 ? (X0 + X1) / 2 : X0 + (i * (X1 - X0)) / (n - 1);
  const y = (v: number) => Y1 - ((v - alt) / (ust - alt)) * (Y1 - Y0);
  const adim = ust - alt > 50 ? 20 : 10;
  const izgara: number[] = [];
  for (let v = alt; v <= ust; v += adim) izgara.push(v);

  const goster = (
    olay: React.PointerEvent<SVGElement>,
    program: number,
    hafta: number | null,
  ) => {
    const alan = kutu.current?.getBoundingClientRect();
    if (!alan) return;
    setIpucu({
      program,
      hafta,
      sol: olay.clientX - alan.left,
      ust: olay.clientY - alan.top,
    });
  };

  const secili = ipucu?.program ?? null;
  const soluk = (s: number) =>
    secili !== null && secili !== s ? "opacity-25" : "opacity-100";
  const aktif = ipucu ? seyir.programlar[ipucu.program] : null;
  const aktifDeger =
    ipucu && aktif && ipucu.hafta !== null ? aktif.oranlar[ipucu.hafta] : null;

  return (
    <div ref={kutu} className="relative" onPointerLeave={() => setIpucu(null)}>
      <svg
        viewBox={`0 0 ${G} 210`}
        className="block h-auto w-full overflow-visible"
        role="img"
        aria-label={`Programların haftalık etkinlik katılımı: ${seyir.programlar
          .map(
            (e) =>
              `${e.ad} ${e.oranlar.map((v, i) => `${seyir.etiketler[i]} ${formatOran(v)}`).join(", ")}`,
          )
          .join("; ")}. Program ortalaması: ${seyir.ortalama
          .map((v, i) => `${seyir.etiketler[i]} ${formatOran(v)}`)
          .join(", ")}`}
      >
        {izgara.map((v) => (
          <g key={v}>
            <line
              x1={X0 - 10}
              x2={X1 + 10}
              y1={y(v)}
              y2={y(v)}
              className="stroke-border"
            />
            <text
              x={X0 - 18}
              y={y(v) + 4}
              textAnchor="end"
              className="fill-muted-foreground text-label"
            >
              %{v}
            </text>
          </g>
        ))}
        <path
          d={yol(seyir.ortalama, x, y)}
          fill="none"
          strokeWidth="2"
          strokeDasharray="6 5"
          className={`stroke-muted-foreground transition-opacity duration-200 motion-reduce:transition-none ${
            secili === null ? "opacity-100" : "opacity-25"
          }`}
        />
        {seyir.programlar.map((e, s) => (
          <g
            key={e.kod}
            className={`transition-opacity duration-200 motion-reduce:transition-none ${soluk(s)}`}
          >
            <path
              d={yol(e.oranlar, x, y)}
              fill="none"
              strokeWidth={secili === s ? 3 : 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className={PROGRAM_RENGI[e.kod].cizgi}
            />
            {e.oranlar.map((v, i) =>
              v === null ? null : (
                <circle
                  key={i}
                  cx={x(i)}
                  cy={y(v)}
                  r="4"
                  strokeWidth="2"
                  className={`fill-card ${PROGRAM_RENGI[e.kod].cizgi}`}
                />
              ),
            )}
          </g>
        ))}
        {/* Görünmez geniş hedefler: ince çizgiyi ve noktayı yakalamak kolay
            olsun. Çizgiler önce, noktalar üstte. */}
        {seyir.programlar.map((e, s) => (
          <path
            key={`hedef-${e.kod}`}
            d={yol(e.oranlar, x, y)}
            fill="none"
            stroke="transparent"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
            pointerEvents="stroke"
            onPointerMove={(o) => goster(o, s, null)}
          />
        ))}
        {seyir.programlar.map((e, s) =>
          e.oranlar.map((v, i) =>
            v === null ? null : (
              <circle
                key={`hedef-${e.kod}-${i}`}
                cx={x(i)}
                cy={y(v)}
                r="10"
                fill="transparent"
                onPointerMove={(o) => goster(o, s, i)}
              />
            ),
          ),
        )}
        {seyir.etiketler.map((t, i) => (
          <text
            key={t}
            x={x(i)}
            y="204"
            textAnchor="middle"
            className={`fill-foreground text-label ${i === n - 1 ? "font-semibold" : ""}`}
          >
            {t}
          </text>
        ))}
      </svg>
      {ipucu && aktif && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-full flex-col gap-0.5 rounded-md border border-border bg-card px-2.5 py-1.5 whitespace-nowrap shadow-card"
          style={{ left: ipucu.sol, top: ipucu.ust - 10 }}
        >
          <span className="flex items-center gap-1.5 font-heading text-heading-sm text-foreground">
            <span
              className={`size-2.5 shrink-0 ${PROGRAM_RENGI[aktif.kod].zemin}`}
            />
            {aktif.ad}
          </span>
          {ipucu.hafta !== null && (
            <span className="text-body-sm text-muted-foreground tabular-nums">
              {seyir.etiketler[ipucu.hafta]} haftası ·{" "}
              <b className="font-semibold text-foreground">
                {formatOran(aktifDeger)}
              </b>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
