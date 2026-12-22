"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { URUN_ASAMALARI } from "@/lib/urun-asamasi";

import "./SprintUrunleriPanosu.css";
import {
  DALLAR,
  donemler,
  yuzde,
  type DalKodu,
  type SprintUrunu,
} from "./sprint-urunleri";

// Sprint ürünleri V8 · gelişim programları: tuvaldeki tasarımın
// (tasarim2/UrunlerSprintV8.dc.html, draw()) birebir aktarımı. Başlık + dönem
// seçici, 4 sayı kartı, dal × aşama orantılı kutular (dala dokununca türleri
// açılır), dönem dönem yığılmış sütunlar, yayına çıkan halkası.

/** Dal renkleri (tasarım: Yazılım turuncu, Animasyon camgöbeği, Yeni Medya pembe). */
const DAL_RENGI: Record<DalKodu, string> = {
  yazilim: "var(--color-chart-1)",
  animasyon: "var(--color-chart-4)",
  yeni_medya: "var(--color-chart-5)",
};
/** Türler dalın içinde bu sırayla renk alır (tasarımdaki tür renkleri). */
const TUR_RENKLERI: Record<DalKodu, number[]> = {
  yazilim: [1, 2, 3, 6, 7, 8, 4, 5],
  animasyon: [4, 8, 6, 7, 2, 3, 1, 5],
  yeni_medya: [5, 7, 8, 2, 3, 6, 1, 4],
};
/**
 * Aşama koyuluğu (Fikir → Yayında). En koyusu %60: yazı dört aşamada da
 * `foreground` kalır, kutudan kutuya renk değiştirmez (DESIGN_RULES §4).
 */
const KOYULUK = [0.14, 0.3, 0.45, 0.6];
const tint = (renk: string, a: number) =>
  `color-mix(in srgb, ${renk} ${Math.round(a * 100)}%, var(--color-card))`;
const degisken = (v: Record<string, string | number>) => v as CSSProperties;

interface Kolon {
  k: string;
  n: string;
  c: string;
  items: SprintUrunu[];
}

function useGenislik<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function Kart({
  baslik,
  alt,
  children,
}: {
  baslik: string;
  alt: string;
  children: ReactNode;
}) {
  return (
    <section className={"uc"}>
      <div className={"uh"}>
        <div>
          <h3>{baslik}</h3>
          <p>{alt}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

const Lejant = ({ ogeler }: { ogeler: [string, string][] }) => (
  <div className={"lg2"}>
    {ogeler.map(([c, n]) => (
      <span key={n}>
        <i style={degisken({ "--r": c })} className={"lejantRenk"} />
        {n}
      </span>
    ))}
  </div>
);

/** cardsProp: alan ürün sayısıyla orantılı kutular; dala dokununca türleri. */
function Kutular({
  kolonlar,
  H,
  tiklanir,
  secilen,
  girerken,
  onSec,
}: {
  kolonlar: Kolon[];
  H: number;
  tiklanir: boolean;
  secilen: string | null;
  girerken: boolean;
  onSec: (k: string) => void;
}) {
  const [ref, W] = useGenislik<HTMLDivElement>();
  const g = 6;
  const HD = 46;
  const canli = kolonlar.filter((c) => c.items.length);
  const tot = canli.reduce((a, c) => a + c.items.length, 0);
  let x = 0;
  return (
    <>
      <div
        ref={ref}
        className={`${"tm"} ${"tmp"} ${secilen ? "picking" : ""}`}
        style={{ height: H + HD + 6 }}
      >
        {tot === 0 ? (
          <div className={"veriYok"}>Veri yok</div>
        ) : (
          W > 0 &&
          canli.map((col, k) => {
            const n = col.items.length;
            const cw = ((W - g * (canli.length - 1)) * n) / tot;
            const left = x;
            x += cw + g;
            const satirlar = [3, 2, 1, 0]
              .map((si) => [si, col.items.filter((i) => i.asama === si).length])
              .filter(([, v]) => v);
            const avail = H - g * (satirlar.length - 1);
            let y = HD;
            const ic = (
              <>
                <div className={"tmh2"} style={{ width: cw }}>
                  <span className={"tmhAd"}>
                    <i
                      style={degisken({ "--r": col.c })}
                      className={"lejantRenk"}
                    />
                    <b>{col.n}</b>
                  </span>
                  <span className={`${"mn"} ${"tmhSayi"}`}>{n}</span>
                  <span className={`${"mn"} ${"tmhYuzde"}`}>
                    %{yuzde(n, tot)}
                  </span>
                </div>
                {satirlar.map(([si, v]) => {
                  const h = (avail * v) / n;
                  const top = y;
                  y += h + g;
                  const kucuk = h < 46;
                  return (
                    <div
                      key={si}
                      title={`${col.n} · ${URUN_ASAMALARI[si]}: ${v} ürün`}
                      className={`${"tmc"} ${kucuk ? "tmcKucuk" : "tmcBuyuk"}`}
                      style={{
                        top,
                        width: cw,
                        height: h,
                        ...degisken({
                          "--r": tint(col.c, KOYULUK[si]),
                          // Dar sütunda sayı kutudan taşmasın: genişlik de sınırlar.
                          "--fs": `${Math.min(48, Math.max(14, Math.min(h * 0.45, cw * 0.3)))}px`,
                        }),
                      }}
                    >
                      <span>{URUN_ASAMALARI[si]}</span>
                      <b className={"mn"}>{v}</b>
                    </div>
                  );
                })}
              </>
            );
            const sinif = `${"colg2"} ${tiklanir ? "on" : ""} ${secilen === col.k ? "pick" : ""} ${girerken ? "colIn" : ""}`;
            const stil = {
              left,
              width: cw,
              height: H + HD,
              ...degisken({ "--gecikme": `${k * 60}ms` }),
            };
            return tiklanir ? (
              <button
                key={col.k}
                type="button"
                title={`${col.n} · ${n} ürün · türlerini görmek için tıkla`}
                className={sinif}
                style={stil}
                onClick={() => onSec(col.k)}
              >
                {ic}
              </button>
            ) : (
              <div key={col.k} className={sinif} style={stil}>
                {ic}
              </div>
            );
          })
        )}
      </div>
      <div className={"lg2"}>
        <span className={"lgBaslik"}>Aşama:</span>
        {[3, 2, 1, 0].map((si) => (
          <span key={si}>
            <i
              style={degisken({
                "--r": tint("var(--color-text-2)", KOYULUK[si]),
              })}
              className={"lejantRenk"}
            />
            {URUN_ASAMALARI[si]}
          </span>
        ))}
        <span>
          · kutu alanı ürün sayısıyla orantılı · renk koyulaştıkça ürün
          ilerlemiş
        </span>
      </div>
    </>
  );
}

/** perStack: dönem dönem yığılmış sütunlar; seçili dönem dolu, diğerleri soluk. */
function DonemSutunlari({
  donemListesi,
  seriler,
  secili,
}: {
  donemListesi: { id: string; ad: string }[];
  seriler: { n: string; c: string; v: number[] }[];
  secili: number;
}) {
  const [ref, olculen] = useGenislik<HTMLDivElement>();
  const w = olculen || 560;
  const h = 260;
  const adet = Math.max(donemListesi.length, 1);
  const step = (w - 70) / adet;
  const bw = Math.min(70, step * 0.55);
  const X = (i: number) => 50 + i * step + (step - bw) / 2;
  const tots = donemListesi.map((_, i) =>
    seriler.reduce((a, se) => a + se.v[i], 0),
  );
  const mx = Math.max(20, Math.ceil(Math.max(0, ...tots) / 20) * 20);
  const Y = (v: number) => h - 34 - (v / mx) * (h - 56);
  return (
    <div ref={ref}>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" className="block">
        {[0, 1, 2, 3, 4].map((k) => {
          const v = (mx / 4) * k;
          return (
            <g key={k}>
              <line
                x1={40}
                x2={w - 10}
                y1={Y(v)}
                y2={Y(v)}
                className={"cizgi"}
              />
              <text x={34} y={Y(v) + 4} textAnchor="end" className={"ax"}>
                {v}
              </text>
            </g>
          );
        })}
        {donemListesi.map((p, i) => {
          const on = secili === i;
          let acc = 0;
          return (
            <g key={p.id}>
              {seriler.map((se) => {
                const v = se.v[i];
                const y0 = Y(acc + v);
                const hh = Y(acc) - Y(acc + v);
                acc += v;
                return (
                  <rect
                    key={se.n}
                    x={X(i)}
                    y={y0}
                    width={bw}
                    height={hh}
                    rx={2}
                    style={degisken({ "--r": se.c })}
                    className={"sutun"}
                    opacity={on ? 1 : 0.28}
                  >
                    <title>{`${p.id} · ${se.n}: ${v}`}</title>
                  </rect>
                );
              })}
              <text
                x={X(i) + bw / 2}
                y={Y(tots[i]) - 8}
                textAnchor="middle"
                className={"vl"}
                opacity={on ? 1 : 0.5}
              >
                {tots[i]}
              </text>
              <text
                x={X(i) + bw / 2}
                y={h - 16}
                textAnchor="middle"
                className={`${"ax"} ${on ? "axOn" : ""}`}
              >
                {p.id}
              </text>
              <text
                x={X(i) + bw / 2}
                y={h - 3}
                textAnchor="middle"
                className={"ax2"}
              >
                {p.ad}
              </text>
            </g>
          );
        })}
      </svg>
      <Lejant ogeler={seriler.map((se) => [se.c, se.n])} />
    </div>
  );
}

export function SprintUrunleriPanosu({
  urunler,
  baslik,
}: {
  urunler: readonly SprintUrunu[];
  baslik: ReactNode;
}) {
  const donemListesi = donemler(urunler);
  const [sel, setSel] = useState(Math.max(0, donemListesi.length - 1));
  const [acik, setAcik] = useState(false);
  const [dal, setDal] = useState<DalKodu | null>(null);
  const [secilen, setSecilen] = useState<string | null>(null);
  const [girerken, setGirerken] = useState(false);

  const p = donemListesi[sel];
  const prev = sel > 0 ? donemListesi[sel - 1] : null;
  const B = dal ? DALLAR.find((d) => d.kod === dal)! : null;
  const donemde = (d: { ad: string } | null | undefined) =>
    d ? urunler.filter((u) => u.donem === d.ad) : [];
  const buDonem = donemde(p);

  // Seçili dalın türleri ya da üç dal.
  const turler = B
    ? [...new Set(urunler.filter((u) => u.dal === B.kod).map((u) => u.tur))]
        .map((t) => ({
          t,
          n: urunler.filter((u) => u.dal === B.kod && u.tur === t).length,
        }))
        .sort((a, b) => b.n - a.n || a.t.localeCompare(b.t, "tr"))
        .map((x, i) => ({
          k: x.t,
          n: x.t,
          c: `var(--color-chart-${TUR_RENKLERI[B.kod][i % 8]})`,
        }))
    : [];
  const kolonlariKur = (liste: readonly SprintUrunu[]): Kolon[] =>
    B
      ? turler.map((t) => ({
          ...t,
          items: liste.filter((u) => u.dal === B.kod && u.tur === t.k),
        }))
      : DALLAR.map((d) => ({
          k: d.kod,
          n: d.ad,
          c: DAL_RENGI[d.kod],
          items: liste.filter((u) => u.dal === d.kod),
        }));
  const cols = kolonlariKur(buDonem);
  const prevCols = prev ? kolonlariKur(donemde(prev)) : null;
  const all = cols.reduce((a, c) => a + c.items.length, 0);
  const prevAll = prevCols?.reduce((a, c) => a + c.items.length, 0) ?? null;
  const dlt = (a: number, b: number | null) =>
    b === null
      ? "ilk dönem"
      : `önceki döneme göre ${a - b > 0 ? "+" : ""}${a - b}`;
  const seriler = cols.map((c) => ({
    n: c.n,
    c: c.c,
    v: donemListesi.map(
      (d) =>
        kolonlariKur(donemde(d)).find((x) => x.k === c.k)?.items.length ?? 0,
    ),
  }));
  const yayinda = cols
    .flatMap((c) => c.items)
    .filter((u) => u.asama === 3).length;
  const sonDonem = sel === donemListesi.length - 1;

  function dalSec(k: string) {
    if (secilen) return;
    setSecilen(k);
    const az = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(
      () => {
        setDal(k as DalKodu);
        setSecilen(null);
        setGirerken(!az);
      },
      az ? 0 : 380,
    );
  }

  const etiket = p ? `${p.id} · ${p.ad}` : "Veri yok";

  return (
    <div className="uroot">
      <div className={"ust"}>
        <div className={"ustSol"}>
          {baslik}
          {B && (
            <div className={"crumbs"}>
              <button
                type="button"
                className={"crumb"}
                onClick={() => {
                  setDal(null);
                  setGirerken(false);
                }}
              >
                ← Tüm gelişim programları
              </button>
              <span className={"ayrac"}>›</span>
              <span
                className={`${"crumb"} ${"crumbOn"}`}
                style={degisken({
                  "--r": tint(DAL_RENGI[B.kod], 0.18),
                  "--k": DAL_RENGI[B.kod],
                })}
              >
                {B.ad}
              </span>
            </div>
          )}
        </div>
        <div className="relative">
          <button
            type="button"
            className={"dd"}
            aria-expanded={acik}
            aria-haspopup="listbox"
            onClick={() => setAcik(!acik)}
          >
            <span className={"ddEt"}>Dönem</span>
            <b>{etiket}</b>
            <span className={"ddOk"} aria-hidden="true">
              ▾
            </span>
          </button>
          {acik && (
            <div className={"ddm"} role="listbox" aria-label="Dönem">
              {donemListesi.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  role="option"
                  aria-selected={i === sel}
                  className={`${"ddi"} ${i === sel ? "ddiOn" : ""}`}
                  onClick={() => {
                    setSel(i);
                    setAcik(false);
                  }}
                >
                  <span>
                    {d.id} · {d.ad}
                  </span>
                  <span className={`${"mn"} ${"ddiSayi"}`}>
                    {donemde(d).length} ürün
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={"g4"}>
        <div className={`${"kq"} ${"hl"}`}>
          <div className={"kqL"}>
            {p ? `${p.id} · ` : ""}
            {B ? `${B.ad} · ` : ""}başlayan ürün
          </div>
          <div className={"kqV"}>
            <span className={"mn"}>{all}</span>
          </div>
          <div className={"kqN"}>{dlt(all, prevAll)}</div>
        </div>
        {cols.map((c) => {
          const n = c.items.length;
          const ic = (
            <>
              <div className={"kqL"}>
                <i style={degisken({ "--r": c.c })} className={"lejantRenk"} />
                {c.n}
              </div>
              <div className={"kqV"}>
                <span className={"mn"}>{n}</span>
                <span>%{yuzde(n, all)}</span>
              </div>
              <div className={"kqN"}>
                {dlt(
                  n,
                  prevCols
                    ? (prevCols.find((x) => x.k === c.k)?.items.length ?? 0)
                    : null,
                )}
              </div>
            </>
          );
          return B ? (
            <div key={c.k} className={"kq"}>
              {ic}
            </div>
          ) : (
            <button
              key={c.k}
              type="button"
              className={`${"kq"} ${"ck2"}`}
              onClick={() => setDal(c.k as DalKodu)}
            >
              {ic}
            </button>
          );
        })}
      </div>

      <div className={"g2"}>
        <Kart
          baslik={
            B
              ? `${B.ad} · ürün türleri ve bugünkü aşama`
              : "Seçili dönemin ürünleri · gelişim programı ve bugünkü aşama"
          }
          alt={`${etiket} · ${all} ürün · kutu alanı ürün sayısıyla orantılı${B ? "" : " · bir programa dokun, türleri açılsın"}`}
        >
          <Kutular
            key={dal ?? "dallar"}
            kolonlar={cols}
            H={380}
            tiklanir={!B}
            secilen={secilen}
            girerken={girerken}
            onSec={dalSec}
          />
        </Kart>
        <div className={"col"}>
          <Kart
            baslik={
              B ? `${B.ad} · dönem dönem` : "Gelişim programları · dönem dönem"
            }
            alt={
              B
                ? "Türlere göre başlayan ürün"
                : "Gelişim programlarına göre başlayan ürün"
            }
          >
            {donemListesi.length ? (
              <DonemSutunlari
                donemListesi={donemListesi}
                seriler={seriler}
                secili={sel}
              />
            ) : (
              <div className={"veriYok"}>Veri yok</div>
            )}
          </Kart>
          <Kart
            baslik="Yayına çıkan"
            alt={`${B ? `${B.ad} · ` : ""}bu dönemin ürünlerinden yayında olan`}
          >
            <div className={"halkaSatir"}>
              <svg
                width={110}
                height={110}
                viewBox="0 0 120 120"
                aria-hidden="true"
              >
                <circle
                  cx={60}
                  cy={60}
                  r={48}
                  fill="none"
                  strokeWidth={14}
                  className={"halkaZemin"}
                />
                <circle
                  cx={60}
                  cy={60}
                  r={48}
                  fill="none"
                  strokeWidth={14}
                  strokeLinecap="round"
                  strokeDasharray={`${((yayinda / Math.max(1, all)) * 301.6).toFixed(1)} 301.6`}
                  transform="rotate(-90 60 60)"
                  className={"halkaDolu"}
                />
                <text
                  x={60}
                  y={66}
                  textAnchor="middle"
                  className={`${"vl"} ${"halkaYazi"}`}
                >
                  %{yuzde(yayinda, all)}
                </text>
              </svg>
              <div>
                <span className={`${"mn"} ${"yayinSayi"}`}>{yayinda}</span>
                <span className={`${"mn"} ${"yayinToplam"}`}> / {all}</span>
                <div className={"not"}>
                  {sonDonem ? "Dönem sürüyor" : "Dönem tamamlandı"}
                </div>
              </div>
            </div>
          </Kart>
        </div>
      </div>
    </div>
  );
}
