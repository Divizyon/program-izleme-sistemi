"use client";

import { useState } from "react";

import { ALT_BASLIK, GIRDI, KUTU } from "@/components/gorunum";

import {
  ASAMALAR,
  DALLAR,
  VERI_YOK,
  donemler,
  oncekiDonem,
  sutunlar,
  varsayilanDonem,
  yuzde,
  type SprintUrunu,
  type Sutun,
} from "./sprint-urunleri";

// Sprint ürünleri V8 · gelişim programları (tuval, 20 Aralık): dönem seçici,
// gösterge kutuları, dal (ya da seçili dalın türleri) × aşama orantılı
// kutuları, dönem dönem yığılmış sütunlar ve yayına çıkan halkası. Bir dala
// dokununca o dalın türleri açılır.

const RENK = [
  "bg-chart-1",
  "bg-chart-4",
  "bg-chart-5",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-6",
  "bg-chart-7",
  "bg-chart-8",
] as const;

/** Dallar sabit renkte; türler sıralarına göre; "Veri yok" gri. */
function renk(ad: string, i: number): string {
  if (ad === VERI_YOK) return "bg-muted-foreground";
  const d = DALLAR.findIndex((x) => x.ad === ad);
  return RENK[(d >= 0 ? d : i) % RENK.length];
}

/** Aşama ilerledikçe renk koyulaşır (ASAMALAR sırasıyla). */
const KOYULUK = [
  "opacity-100",
  "opacity-75",
  "opacity-50",
  "opacity-30",
  "opacity-15",
] as const;

const yuzdeMetni = (y: number | null) => (y === null ? VERI_YOK : `%${y}`);

function fark(simdi: number, once: number | null): string {
  if (once === null) return "önceki dönem yok";
  const f = simdi - once;
  return `önceki döneme göre ${f > 0 ? "+" : ""}${f}`;
}

function Gosterge({
  baslik,
  sayi,
  alt,
  vurgu = false,
  renkSinifi,
  onClick,
}: {
  baslik: string;
  sayi: number;
  alt: string;
  vurgu?: boolean;
  renkSinifi?: string;
  onClick?: () => void;
}) {
  const ic = (
    <>
      <span className="flex items-center gap-2 text-label text-muted-foreground">
        {renkSinifi && (
          <i
            aria-hidden="true"
            className={`size-2.5 rounded-sm ${renkSinifi}`}
          />
        )}
        {baslik}
      </span>
      <span className="font-mono text-display text-foreground tabular-nums">
        {sayi}
      </span>
      <span className="text-body-sm text-muted-foreground">{alt}</span>
    </>
  );
  const sinif = `${KUTU} flex flex-col gap-1 text-left ${vurgu ? "border-brand" : ""}`;
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={`${sinif} transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none`}
    >
      {ic}
    </button>
  ) : (
    <div className={sinif}>{ic}</div>
  );
}

/** Kutu alanı ürün sayısıyla orantılı: sütun genişliği toplam, kutu yüksekliği aşama payı. */
function OrantiliKutular({
  liste,
  sec,
}: {
  liste: readonly Sutun[];
  sec: ((ad: string) => void) | null;
}) {
  const toplam = liste.reduce((a, s) => a + s.toplam, 0);
  return (
    <div className="flex h-96 gap-1.5">
      {liste.map((s, i) => {
        const ic = (
          <>
            <span className="flex flex-wrap items-center gap-x-2 text-body-sm text-foreground">
              <i
                aria-hidden="true"
                className={`size-2.5 rounded-sm ${renk(s.ad, i)}`}
              />
              <b className="font-medium">{s.ad}</b>
              <span className="font-mono tabular-nums">{s.toplam}</span>
              <span className="font-mono text-muted-foreground tabular-nums">
                {yuzdeMetni(yuzde(s.toplam, toplam))}
              </span>
            </span>
            <span className="flex min-h-0 flex-1 flex-col gap-1">
              {ASAMALAR.map((a, j) =>
                s.asamalar[j] ? (
                  <span
                    key={a.ad}
                    title={`${s.ad} · ${a.ad}: ${s.asamalar[j]} ürün`}
                    className="relative flex min-h-6 items-center justify-between overflow-hidden rounded-md px-2 text-body-sm text-foreground"
                    style={{ flexGrow: s.asamalar[j] }}
                  >
                    <i
                      aria-hidden="true"
                      className={`absolute inset-0 ${renk(s.ad, i)} ${KOYULUK[j]}`}
                    />
                    <span className="relative truncate">{a.ad}</span>
                    <b className="relative font-mono font-medium tabular-nums">
                      {s.asamalar[j]}
                    </b>
                  </span>
                ) : null,
              )}
            </span>
          </>
        );
        const sinif = "flex min-w-16 flex-col gap-2 text-left";
        return sec && s.ad !== VERI_YOK ? (
          <button
            key={s.ad}
            type="button"
            onClick={() => sec(s.ad)}
            title={`${s.ad} · türlerini görmek için tıkla`}
            className={`${sinif} rounded-md transition-transform duration-200 hover:-translate-y-1 motion-reduce:transition-none`}
            style={{ flexGrow: s.toplam, flexBasis: 0 }}
          >
            {ic}
          </button>
        ) : (
          <div
            key={s.ad}
            className={sinif}
            style={{ flexGrow: s.toplam, flexBasis: 0 }}
          >
            {ic}
          </div>
        );
      })}
    </div>
  );
}

function AsamaAciklamasi() {
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-muted-foreground">
      <span className="font-medium text-foreground">Aşama:</span>
      {ASAMALAR.map((a, j) => (
        <span key={a.ad} className="inline-flex items-center gap-1.5">
          <i
            aria-hidden="true"
            className={`size-2.5 rounded-sm bg-foreground ${KOYULUK[j]}`}
          />
          {a.ad}
        </span>
      ))}
      <span>· kutu alanı ürün sayısıyla orantılı</span>
    </p>
  );
}

function DonemSutunlari({
  liste,
  urunler,
  alan,
  secili,
}: {
  liste: readonly string[];
  urunler: readonly SprintUrunu[];
  alan: "dal" | "tur";
  secili: string;
}) {
  const seriler = sutunlar(urunler, alan).map((s) => s.ad);
  const sayi = (d: string, ad: string) =>
    urunler.filter((u) => u.donem === d && u[alan] === ad).length;
  const toplamlar = liste.map(
    (d) => urunler.filter((u) => u.donem === d).length,
  );
  const en = Math.max(1, ...toplamlar);
  return (
    <>
      <div className="flex h-52 items-end gap-4 border-b border-border px-2">
        {liste.map((d, i) => (
          <div
            key={d}
            className={`flex h-full flex-1 flex-col items-center justify-end gap-1 ${d === secili ? "" : "opacity-40"}`}
          >
            <span className="font-mono text-body-sm text-foreground tabular-nums">
              {toplamlar[i]}
            </span>
            <div
              className="flex w-full max-w-16 flex-col-reverse overflow-hidden rounded-sm"
              style={{ height: `${(toplamlar[i] / en) * 85}%` }}
            >
              {seriler.map((ad, k) =>
                sayi(d, ad) ? (
                  <i
                    key={ad}
                    title={`${d} · ${ad}: ${sayi(d, ad)}`}
                    className={renk(ad, k)}
                    style={{ flexGrow: sayi(d, ad) }}
                  />
                ) : null,
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-4 px-2 pt-1">
        {liste.map((d) => (
          <span
            key={d}
            className={`flex-1 text-center font-mono text-label ${d === secili ? "text-foreground" : "text-muted-foreground"}`}
          >
            {d}
          </span>
        ))}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-body-sm text-muted-foreground">
        {seriler.map((ad, k) => (
          <span key={ad} className="inline-flex items-center gap-1.5">
            <i
              aria-hidden="true"
              className={`size-2.5 rounded-sm ${renk(ad, k)}`}
            />
            {ad}
          </span>
        ))}
      </p>
    </>
  );
}

function YayinHalkasi({
  yayinda,
  toplam,
}: {
  yayinda: number;
  toplam: number;
}) {
  const cevre = 2 * Math.PI * 48;
  const y = yuzde(yayinda, toplam);
  return (
    <div className="flex items-center gap-5">
      <svg
        viewBox="0 0 120 120"
        className="size-28 shrink-0"
        aria-hidden="true"
      >
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          strokeWidth="14"
          className="stroke-muted"
        />
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          strokeWidth="14"
          strokeLinecap="round"
          className="stroke-brand"
          strokeDasharray={`${((y ?? 0) / 100) * cevre} ${cevre}`}
          transform="rotate(-90 60 60)"
        />
        <text
          x="60"
          y="67"
          textAnchor="middle"
          fontSize="20"
          className="fill-foreground font-mono"
        >
          {yuzdeMetni(y)}
        </text>
      </svg>
      <p className="font-mono text-heading-md text-foreground tabular-nums">
        {yayinda}
        <span className="text-body-md text-muted-foreground"> / {toplam}</span>
      </p>
    </div>
  );
}

export function SprintUrunleriPanosu({
  urunler,
}: {
  urunler: readonly SprintUrunu[];
}) {
  const liste = donemler(urunler);
  const [donem, setDonem] = useState(varsayilanDonem(liste));
  const [dal, setDal] = useState<string | null>(null);

  if (donem === null) {
    return <p className="text-body-md text-muted-foreground">{VERI_YOK}</p>;
  }

  const dalda = dal ? urunler.filter((u) => u.dal === dal) : urunler;
  const alan = dal ? "tur" : "dal";
  const bu = dalda.filter((u) => u.donem === donem);
  const onceki = oncekiDonem(liste, donem);
  const once = onceki ? dalda.filter((u) => u.donem === onceki) : null;
  const sutun = sutunlar(bu, alan);
  const oncekiSayi = (ad: string) =>
    once ? once.filter((u) => u[alan] === ad).length : null;
  const yayinda = bu.filter((u) => u.asama === "live").length;

  return (
    <section aria-label="Sprint ürünleri" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {dal ? (
          <div className="flex items-center gap-2 text-body-md">
            <button
              type="button"
              onClick={() => setDal(null)}
              className={GIRDI}
            >
              ← Tüm gelişim programları
            </button>
            <span aria-hidden="true" className="text-muted-foreground">
              ›
            </span>
            <span className="font-medium text-foreground">{dal}</span>
          </div>
        ) : (
          <span />
        )}
        <label className="flex items-center gap-2 text-body-md text-muted-foreground">
          Dönem
          <select
            value={donem}
            onChange={(e) => setDonem(e.target.value)}
            className={`${GIRDI} text-foreground`}
          >
            {liste.map((d) => (
              <option key={d} value={d}>
                {d} · {urunler.filter((u) => u.donem === d).length} ürün
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Gosterge
          vurgu
          baslik={`${donem} · ${dal ? `${dal} · ` : ""}ürün`}
          sayi={bu.length}
          alt={fark(bu.length, once?.length ?? null)}
        />
        {sutun.map((s, i) => (
          <Gosterge
            key={s.ad}
            baslik={s.ad}
            sayi={s.toplam}
            renkSinifi={renk(s.ad, i)}
            alt={`${yuzdeMetni(yuzde(s.toplam, bu.length))} · ${fark(s.toplam, oncekiSayi(s.ad))}`}
            onClick={!dal && s.ad !== VERI_YOK ? () => setDal(s.ad) : undefined}
          />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <div className={`${KUTU} xl:col-span-3`}>
          <h3 className={ALT_BASLIK}>
            {dal
              ? `${dal} · ürün türleri ve bugünkü aşama`
              : "Seçili dönemin ürünleri · gelişim programı ve bugünkü aşama"}
          </h3>
          <p className="mb-4 text-body-sm text-muted-foreground">
            {donem} · {bu.length} ürün
            {dal ? "" : " · bir programa dokun, türleri açılsın"}
          </p>
          {bu.length ? (
            <>
              <OrantiliKutular liste={sutun} sec={dal ? null : setDal} />
              <AsamaAciklamasi />
            </>
          ) : (
            <p className="text-body-md text-muted-foreground">{VERI_YOK}</p>
          )}
        </div>
        <div className="flex flex-col gap-4 xl:col-span-2">
          <div className={KUTU}>
            <h3 className={ALT_BASLIK}>
              {dal
                ? `${dal} · dönem dönem`
                : "Gelişim programları · dönem dönem"}
            </h3>
            <p className="mb-4 text-body-sm text-muted-foreground">
              {dal ? "Türlere göre ürün" : "Gelişim programlarına göre ürün"}
            </p>
            <DonemSutunlari
              liste={liste}
              urunler={dalda}
              alan={alan}
              secili={donem}
            />
          </div>
          <div className={KUTU}>
            <h3 className={ALT_BASLIK}>Yayına çıkan</h3>
            <p className="mb-4 text-body-sm text-muted-foreground">
              {dal ? `${dal} · ` : ""}bu dönemin ürünlerinden aşaması Yayında
              olan
            </p>
            <YayinHalkasi yayinda={yayinda} toplam={bu.length} />
          </div>
        </div>
      </div>
      <p className="text-body-sm text-muted-foreground">
        Aşamalar Marketplace olgunluk seviyeleridir; aşaması girilmemiş ürün
        &ldquo;{VERI_YOK}&rdquo;. QA test dönemlerinin ürünleri gösterilmez.
      </p>
    </section>
  );
}
