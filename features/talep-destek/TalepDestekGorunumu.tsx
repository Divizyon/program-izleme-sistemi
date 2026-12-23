"use client";

import { useEffect, useId, useRef, useState } from "react";

import type { Gun } from "@/lib/devam";
import {
  haftalikTalepler,
  turaGoreSuz,
  type DestekTalebi,
} from "@/lib/talep-destek";
import { talepSayilariniHesapla } from "@/lib/talep-yanit-ortalamasi";

import "./TalepDestek.css";

// Grafik kutunun boş alanını doldurur (22 Aralık): viewBox ölçülen alandır.
// Ölçülene kadar tasarımdaki 1200 × 420.
const ILK_ALAN = { en: 1200, boy: 420 };
const X0 = 46;
const YT = 14;
/** Bir haftanın adının sığdığı en dar aralık; dar ekranda çizim küçülür. */
const EN_DAR_HAFTA = 56;
/** Bilgi kutusunun noktanın üstüne sığdığı en az yer (px); yoksa yana geçer. */
const KUTU_BOYU = 130;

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

const toplam = (d: readonly number[]) => d.reduce((a, b) => a + b, 0);

/** Lejant işareti: çizgi ve ortasında halka. */
function Isaret({ tur }: { tur: "destek" | "oneri" }) {
  return (
    <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true">
      <line
        x1="2"
        y1="5"
        x2="20"
        y2="5"
        className={tur}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="11" cy="5" r="3.5" className={`nokta ${tur}`} />
    </svg>
  );
}

export function TalepDestekGorunumu({
  talepler,
  bugun,
  ilkGun,
}: {
  talepler: readonly DestekTalebi[];
  bugun: Gun;
  ilkGun?: Gun;
}) {
  const k = talepSayilariniHesapla(talepler);
  const oran = k.gelen ? Math.round((k.yanitlanan / k.gelen) * 100) : null;
  const haftalar = haftalikTalepler(talepler, bugun, ilkGun);
  const gelenler = (tur: "destek" | "oneri") =>
    haftalikTalepler(turaGoreSuz(talepler, tur), bugun, ilkGun).map(
      (h) => h.gelen,
    );
  const destek = gelenler("destek");
  const oneri = gelenler("oneri");
  // "Diğer" türü çizilmez ama toplamlarda var; sayısı yazılır ki toplam tutsun.
  const diger = haftalar.map((h, i) => h.gelen - destek[i] - oneri[i]);
  const digerYaz = (n: number) => (n > 0 ? ` · ${n} diğer` : "");

  const [secim, setSecim] = useState<number | null>(null);
  const sec = secim ?? haftalar.length - 1;
  /** Farenin ya da klavye odağının üzerinde olduğu hafta. */
  const [uzeri, setUzeri] = useState<number | null>(null);
  const one = uzeri !== null && uzeri < haftalar.length ? uzeri : null;
  const kirpma = useId();

  const alanRef = useRef<HTMLDivElement>(null);
  const [alan, setAlan] = useState(ILK_ALAN);
  useEffect(() => {
    const oge = alanRef.current;
    if (!oge) return;
    const izleyici = new ResizeObserver(([{ contentRect: k }]) => {
      if (k.width > 0 && k.height > 0)
        setAlan({ en: Math.round(k.width), boy: Math.round(k.height) });
    });
    izleyici.observe(oge);
    return () => izleyici.disconnect();
  }, []);
  const EN = Math.max(alan.en, X0 + 30 + haftalar.length * EN_DAR_HAFTA);
  const BOY = Math.round((alan.boy * EN) / alan.en);
  const X1 = EN - 30;
  const YB = BOY - 40;

  // Tasarımda eksen 0–15; aşan hafta varsa üç eşit aralıkla büyür.
  const ust = 15 * Math.max(1, Math.ceil(Math.max(...destek, ...oneri) / 15));
  const gen = (X1 - X0) / Math.max(1, haftalar.length - 1);
  const xs = haftalar.map((_, i) => X0 + i * gen);
  const yv = (v: number) => YB - (v / ust) * (YB - YT);
  const yol = (d: readonly number[]) =>
    d.length < 2 ? "" : ileri(egri(d.map((v, i) => [xs[i], yv(v)] as const)));
  const h = haftalar[sec];
  const cizgiler = [
    ["destek", destek],
    ["oneri", oneri],
  ] as const;
  // Kutu, üstteki noktanın üstünde açılır; yer yoksa çizgiyi örtmesin diye yanında.
  const oneY = one === null ? 0 : yv(Math.max(destek[one], oneri[one]));
  const yanda = (oneY * alan.boy) / BOY < KUTU_BOYU;
  const solda = one !== null && one > (haftalar.length - 1) / 2;

  return (
    <>
      <section aria-label="Özet · tüm talepler" className="kartlar">
        <div className="kc">
          <b className="kv">{k.gelen}</b>
          <span className="kyazi">
            <span className="kl">Gelen talep</span>
            <span className="ks">Tümü · geri alınanlar hariç</span>
          </span>
        </div>
        <div className="kc">
          <b className="kv">{k.yanitlanan}</b>
          <span className="kyazi">
            <span className="kl">Yanıtlanan</span>
            <span className="ks">
              Tümü{oran === null ? "" : ` · yanıt oranı %${oran}`}
            </span>
          </span>
        </div>
        <div className="kc bekleyen">
          <b className="kv">{k.bekleyen}</b>
          <span className="kyazi">
            <span className="kl">
              <i aria-hidden="true" />
              Bekleyen
            </span>
            <span className="ks">Tümü · henüz ilk yanıtı yok</span>
          </span>
        </div>
      </section>

      <section aria-labelledby="talep-haftalik" className="grafik">
        <div className="gbas">
          <h2 id="talep-haftalik">Haftalık gelen talepler</h2>
          <span>
            Son {haftalar.length} hafta · toplam{" "}
            {toplam(haftalar.map((x) => x.gelen))} · {toplam(destek)} destek ·{" "}
            {toplam(oneri)} geri bildirim{digerYaz(toplam(diger))}
          </span>
        </div>
        <div className="lejant">
          <span>
            <Isaret tur="destek" />
            Destek
          </span>
          <span>
            <Isaret tur="oneri" />
            Geri bildirim
          </span>
        </div>
        <div
          ref={alanRef}
          className={`cizimAlani ${one === null ? "" : "uzerinde"}`}
          onPointerLeave={() => setUzeri(null)}
        >
          <svg
            viewBox={`0 0 ${EN} ${BOY}`}
            className="cizim"
            role="group"
            aria-label={`Haftalık gelen destek ve geri bildirim talepleri: ${haftalar
              .map(
                (x, i) =>
                  `${haftaAdi(x.baslangic)} ${destek[i]} destek, ${oneri[i]} geri bildirim`,
              )
              .join("; ")}.`}
          >
            {[0, 1, 2, 3].map((n) => {
              const v = (ust / 3) * n;
              return (
                <g key={n}>
                  <line
                    x1={X0}
                    x2={X1}
                    y1={yv(v)}
                    y2={yv(v)}
                    className="izgara"
                  />
                  <text x="34" y={yv(v) + 4} textAnchor="end">
                    {v}
                  </text>
                </g>
              );
            })}
            {one !== null && (
              <line
                x1={xs[one]}
                x2={xs[one]}
                y1={YT}
                y2={YB}
                className="secim"
              />
            )}
            {cizgiler.map(([tur, d]) => (
              <path key={tur} d={yol(d)} className={`cizgi ${tur}`} />
            ))}
            {/* Üzerine gelinen haftanın çizgi parçası: kalın ve dolu renk. */}
            {one !== null && (
              <>
                <clipPath id={kirpma}>
                  <rect x={xs[one] - gen / 2} y={0} width={gen} height={BOY} />
                </clipPath>
                <g clipPath={`url(#${kirpma})`}>
                  {cizgiler.map(([tur, d]) => (
                    <path key={tur} d={yol(d)} className={`cizgi one ${tur}`} />
                  ))}
                </g>
              </>
            )}
            {haftalar.map((x, i) => (
              <g
                key={x.baslangic}
                role="button"
                tabIndex={0}
                aria-pressed={i === sec}
                aria-label={`${haftaAdi(x.baslangic)} haftası`}
                // Fareyle basınca odak almaz, çerçeve çıkmaz; klavyede odak durur.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setSecim(i)}
                onPointerEnter={() => setUzeri(i)}
                onFocus={(e) => {
                  if (e.currentTarget.matches(":focus-visible")) setUzeri(i);
                }}
                onBlur={() => setUzeri(null)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSecim(i);
                  }
                }}
                className={`hafta ${i === one ? "one" : ""}`}
              >
                <rect
                  x={xs[i] - gen / 2}
                  y="4"
                  width={gen}
                  height={YB - 4}
                  fill="transparent"
                />
                {cizgiler.map(([tur, d]) => (
                  <circle
                    key={tur}
                    cx={xs[i]}
                    cy={yv(d[i])}
                    r={i === one ? 9 : i === sec ? 7 : 5}
                    className={`nokta grafik-parcasi ${tur}`}
                  />
                ))}
                <text x={xs[i]} y={YB + 24} textAnchor="middle">
                  {haftaAdi(x.baslangic)}
                </text>
              </g>
            ))}
          </svg>
          {one !== null && (
            <div
              aria-hidden="true"
              style={{
                left: `${(xs[one] / EN) * 100}%`,
                top: `${(oneY / BOY) * 100}%`,
              }}
              className={`pointer-events-none absolute z-10 ${
                yanda
                  ? solda
                    ? "-translate-x-full pr-5"
                    : "pl-5"
                  : `-translate-y-full pb-4 ${
                      one === 0
                        ? "-translate-x-4"
                        : one === haftalar.length - 1
                          ? "-translate-x-full"
                          : "-translate-x-1/2"
                    }`
              }`}
            >
              <div className="ic-kutu flex flex-col gap-0.5 rounded-md border border-border bg-card px-3 py-2 whitespace-nowrap shadow-md motion-safe:animate-belir">
                <span className="text-label font-normal text-muted-foreground">
                  {haftaAdi(haftalar[one].baslangic)} haftası
                </span>
                {(
                  [
                    ["bg-chart-1", destek[one], "destek"],
                    ["bg-chart-3", oneri[one], "geri bildirim"],
                  ] as const
                ).map(([renk, sayi, ad]) => (
                  <span
                    key={ad}
                    className="flex items-center gap-2 text-body-sm text-foreground"
                  >
                    <i className={`size-2 rounded-full ${renk}`} />
                    <b className="font-heading text-heading-md font-semibold tabular-nums">
                      {sayi}
                    </b>
                    {ad}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
        <p className="ozet" aria-live="polite">
          {haftaAdi(h.baslangic)} haftası · {h.gelen} gelen ({destek[sec]}{" "}
          destek · {oneri[sec]} geri bildirim{digerYaz(diger[sec])}) ·{" "}
          {h.yanitlanan} yanıtlandı · {h.bekleyen} bekliyor
        </p>
      </section>
    </>
  );
}
