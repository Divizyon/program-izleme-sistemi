"use client";

import { useState } from "react";

import {
  ALT_BASLIK,
  BASLIK_BLOGU,
  BOLUM_BASLIGI,
  GIRDI,
  KUTU,
} from "@/components/gorunum";
import { Ikon } from "@/components/Ikon";
import { KayanSecim } from "@/components/KayanSecim";
import { formatOran } from "@/lib/devam";

import type { SprintDurumu, TumListeKisisi, TumListeModeli } from "./tum-liste";

const VERI_YOK = "Veri yok";
// tasarim-kurallari-yoksay: baş harf avatarı tam yuvarlaktır (DESIGN_RULES §7 avatar).
const AVATAR = "rounded-full";
const SAYFA_BOYU = 10;
const EN_COK = 4;

/** Seçilen kişilerin renkleri (grafik token'ları), seçim sırasıyla. */
const RENKLER = [
  { zemin: "bg-chart-1", cizgi: "stroke-chart-1", dolgu: "fill-chart-1" },
  { zemin: "bg-chart-2", cizgi: "stroke-chart-2", dolgu: "fill-chart-2" },
  { zemin: "bg-chart-3", cizgi: "stroke-chart-3", dolgu: "fill-chart-3" },
  { zemin: "bg-chart-4", cizgi: "stroke-chart-4", dolgu: "fill-chart-4" },
] as const;

const DUGME =
  "inline-flex h-10 items-center justify-center gap-2 border border-border bg-card px-4 text-body-md font-medium text-foreground transition-colors duration-200 hover:bg-muted disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none";
const SEKME = (secili: boolean) =>
  `inline-flex h-8 items-center px-3.5 text-body-sm font-medium whitespace-nowrap transition-[background-color,color] duration-200 motion-reduce:transition-none ${
    secili
      ? "bg-secili font-semibold text-secili-yazi shadow-card"
      : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
  }`;

const DURUMLAR: Record<
  SprintDurumu,
  { ad: string; kisa: string; sinif: string }
> = {
  tam: {
    ad: "Tam katıldı",
    kisa: "Tam",
    sinif: "bg-chart-1 text-primary-foreground",
  },
  kismen: {
    ad: "Kısmen katıldı",
    kisa: "Kısmen",
    sinif: "bg-warning-subtle text-foreground",
  },
  katilmadi: {
    ad: "Katılmadı",
    kisa: "—",
    sinif: "border border-border bg-muted text-muted-foreground",
  },
  veri_yok: {
    ad: "Veri yok",
    kisa: "",
    sinif: "bg-muted text-muted-foreground",
  },
};

function basHarfler(ad: string): string {
  return ad
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toLocaleUpperCase("tr"))
    .join("");
}

const oranYazisi = (v: number | null) => formatOran(v);
const aktiflikYazisi = (v: number | null) =>
  v === null ? "—" : `${Math.round(v)} / 100`;

interface Olcut {
  ad: string;
  /** null: kaynağı yok (task); satır "Veri yok". */
  deger: ((k: TumListeKisisi, n: number) => number | null) | null;
  yazi: (v: number | null, n: number) => string;
  /** Çubuk ve radar için 0–100. */
  olcek: (v: number, n: number) => number;
}

const OLCUTLER: readonly Olcut[] = [
  {
    ad: "Etkinlik katılımı",
    deger: (k) => k.etkinlikOrani,
    yazi: oranYazisi,
    olcek: (v) => v,
  },
  {
    ad: "Aktiflik",
    deger: (k) => k.aktiflik,
    yazi: aktiflikYazisi,
    olcek: (v) => v,
  },
  {
    ad: "Katıldığı sprint",
    deger: (k) => k.katildigiSprint,
    yazi: (v, n) => (v === null ? "—" : `${v} / ${n}`),
    olcek: (v, n) => (n === 0 ? 0 : (v / n) * 100),
  },
  {
    ad: "Ortalama devam",
    deger: (k) => k.ortalamaDevam,
    yazi: oranYazisi,
    olcek: (v) => v,
  },
  { ad: "Tamamlanan task", deger: null, yazi: () => VERI_YOK, olcek: () => 0 },
  { ad: "İlerleme (task)", deger: null, yazi: () => VERI_YOK, olcek: () => 0 },
];

/** Radar yalnız kaynağı olan dört eksenle çizilir (task eksenleri çıkarıldı). */
const RADAR_OLCUTLERI = OLCUTLER.filter((o) => o.deger !== null);

function Radar({
  secilenler,
  n,
}: {
  secilenler: readonly TumListeKisisi[];
  n: number;
}) {
  const M = 160;
  const R = 110;
  const aci = (i: number) =>
    -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_OLCUTLERI.length;
  const nokta = (i: number, r: number) =>
    `${(M + r * Math.cos(aci(i))).toFixed(1)},${(M + r * Math.sin(aci(i))).toFixed(1)}`;
  return (
    <svg
      viewBox="0 0 320 320"
      className="mx-auto w-full max-w-80 overflow-visible"
      role="img"
      aria-label={secilenler
        .map(
          (k) =>
            `${k.ad}: ${RADAR_OLCUTLERI.map((o) => `${o.ad} ${o.yazi(o.deger!(k, n), n)}`).join(", ")}`,
        )
        .join("; ")}
    >
      {[0.25, 0.5, 0.75, 1].map((h) => (
        <polygon
          key={h}
          points={RADAR_OLCUTLERI.map((_, i) => nokta(i, R * h)).join(" ")}
          className="fill-none stroke-border"
        />
      ))}
      {RADAR_OLCUTLERI.map((o, i) => {
        const c = Math.cos(aci(i));
        return (
          <g key={o.ad}>
            <line
              x1={M}
              y1={M}
              x2={M + R * c}
              y2={M + R * Math.sin(aci(i))}
              className="stroke-border"
            />
            <text
              x={M + (R + 14) * c}
              y={M + (R + 18) * Math.sin(aci(i)) + 4}
              textAnchor={
                Math.abs(c) < 0.2 ? "middle" : c > 0 ? "start" : "end"
              }
              className="fill-muted-foreground text-label"
            >
              {o.ad}
            </text>
          </g>
        );
      })}
      {secilenler.map((k, si) => (
        <polygon
          key={k.id}
          points={RADAR_OLCUTLERI.map((o, i) => {
            const v = o.deger!(k, n);
            return nokta(
              i,
              R * Math.max(0.03, (v === null ? 0 : o.olcek(v, n)) / 100),
            );
          }).join(" ")}
          strokeWidth="2.5"
          strokeLinejoin="round"
          className={`${RENKLER[si].cizgi} ${RENKLER[si].dolgu}`}
          fillOpacity={0.15}
        >
          <title>{k.ad}</title>
        </polygon>
      ))}
    </svg>
  );
}

type Sekme = "devam" | "task" | "ilerleme";

function Trend({
  secilenler,
  sprintAdlari,
}: {
  secilenler: readonly TumListeKisisi[];
  sprintAdlari: readonly string[];
}) {
  const [sekme, setSekme] = useState<Sekme>("devam");
  const G = 1000;
  const X = (i: number) =>
    sprintAdlari.length <= 1
      ? G / 2
      : 60 + (i * (G - 100)) / (sprintAdlari.length - 1);
  const Y = (v: number) => 230 - (v / 100) * 210;
  return (
    <section
      aria-labelledby="trend-basligi"
      className={`${KUTU} flex flex-col gap-3`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="trend-basligi" className={`${BOLUM_BASLIGI} flex-1`}>
          Sprint bazında gelişim
        </h2>
        <KayanSecim
          as="div"
          role="group"
          aria-label="Gösterilen veri"
          className="inline-flex w-fit items-center gap-1 bg-muted p-1"
        >
          {(
            [
              ["devam", "Devam oranı"],
              ["task", "Task sayısı"],
              ["ilerleme", "İlerleme"],
            ] as const
          ).map(([a, ad]) => (
            <button
              key={a}
              type="button"
              aria-pressed={sekme === a}
              onClick={() => setSekme(a)}
              className={SEKME(sekme === a)}
            >
              {ad}
            </button>
          ))}
        </KayanSecim>
      </div>
      {sekme !== "devam" ? (
        <p className="py-10 text-center text-body-md text-muted-foreground">
          {`${VERI_YOK}: ClickUp'ta görevin atandığı kişi saklanmıyor.`}
        </p>
      ) : sprintAdlari.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          Başlamış sprint yok.
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${G} 260`}
            className="w-full overflow-visible"
            role="img"
            aria-label={`Devam oranı sprint bazında: ${secilenler
              .map(
                (k) =>
                  `${k.ad} ${k.sprintler.map((s) => oranYazisi(s.oran)).join(", ")}`,
              )
              .join("; ")}`}
          >
            {[0, 25, 50, 75, 100].map((v) => (
              <g key={v}>
                <line
                  x1={50}
                  x2={G - 20}
                  y1={Y(v)}
                  y2={Y(v)}
                  className="stroke-border"
                />
                <text
                  x={42}
                  y={Y(v) + 4}
                  textAnchor="end"
                  className="fill-muted-foreground text-label"
                >
                  %{v}
                </text>
              </g>
            ))}
            {sprintAdlari.map((ad, i) => (
              <text
                key={ad}
                x={X(i)}
                y={256}
                textAnchor="middle"
                className="fill-muted-foreground text-label"
              >
                {ad}
              </text>
            ))}
            {secilenler.map((k, si) => {
              // Oranı olmayan sprintte çizgi kesilir.
              let d = "";
              let ac = true;
              k.sprintler.forEach((s, i) => {
                if (s.oran === null) {
                  ac = true;
                  return;
                }
                d += `${ac ? "M" : "L"}${X(i)} ${Y(s.oran).toFixed(1)} `;
                ac = false;
              });
              return (
                <g key={k.id}>
                  <path
                    d={d}
                    fill="none"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={RENKLER[si].cizgi}
                  />
                  {k.sprintler.map((s, i) =>
                    s.oran === null ? null : (
                      <circle
                        key={i}
                        cx={X(i)}
                        cy={Y(s.oran)}
                        r="4.5"
                        strokeWidth="2.5"
                        className={`fill-card ${RENKLER[si].cizgi}`}
                      >
                        <title>{`${k.ad} · ${s.ad}: ${oranYazisi(s.oran)}`}</title>
                      </circle>
                    ),
                  )}
                </g>
              );
            })}
          </svg>
          <p className="text-body-sm text-muted-foreground">
            Her sprintin program günlerindeki devam yüzdesi. Noktanın üstüne
            gelince değer görünür.
          </p>
        </>
      )}
    </section>
  );
}

/**
 * Katılımcı listesi V1 (z8r3fedvdk): arama, ekip süzgeci, sayfalı liste ve
 * 2–4 kişinin karşılaştırması. Değerler sunucudan hazır gelir; burada yalnız
 * süzülür ve çizilir.
 */
export function TumListeGorunumu({ model }: { model: TumListeModeli }) {
  const [arama, setArama] = useState("");
  const [ekip, setEkip] = useState<string | null>(null);
  const [sayfa, setSayfa] = useState(0);
  const [secili, setSecili] = useState<readonly string[]>([]);
  const n = model.sprintAdlari.length;

  const aranan = arama.trim().toLocaleLowerCase("tr");
  const suzulmus = model.kisiler.filter(
    (k) =>
      (ekip === null || k.ekip === ekip) &&
      (!aranan || k.ad.toLocaleLowerCase("tr").includes(aranan)),
  );
  const sayfaSayisi = Math.max(1, Math.ceil(suzulmus.length / SAYFA_BOYU));
  const s = Math.min(sayfa, sayfaSayisi - 1);
  const gorunen = suzulmus.slice(s * SAYFA_BOYU, (s + 1) * SAYFA_BOYU);
  const secilenler = secili.flatMap((id) =>
    model.kisiler.filter((k) => k.id === id),
  );
  const dolu = secili.length >= EN_COK;

  const degistir = (id: string) =>
    setSecili((l) =>
      l.includes(id)
        ? l.filter((x) => x !== id)
        : l.length >= EN_COK
          ? l
          : [...l, id],
    );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section
        aria-labelledby="katilimcilar-basligi"
        className={`${KUTU} flex min-w-0 flex-col gap-3.5`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className={BASLIK_BLOGU}>
            <h2 id="katilimcilar-basligi" className={BOLUM_BASLIGI}>
              Katılımcılar
            </h2>
            <p className="mt-0.5 text-body-sm text-muted-foreground">
              Karşılaştırmak istediğin 2–4 kişiyi listeden işaretle
            </p>
          </div>
          <label className={`${GIRDI} flex w-56 items-center gap-2`}>
            <Ikon
              ad="arama"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <input
              type="search"
              placeholder="İsimle ara"
              aria-label="Katılımcı ara"
              value={arama}
              onChange={(e) => {
                setArama(e.target.value);
                setSayfa(0);
              }}
              className="min-w-0 flex-1 bg-transparent"
            />
          </label>
          <KayanSecim
            as="div"
            role="group"
            aria-label="Ekip süzgeci"
            className="inline-flex w-fit flex-wrap items-center gap-1 bg-muted p-1"
          >
            {[null, ...model.ekipler].map((e) => (
              <button
                key={e ?? "tumu"}
                type="button"
                aria-pressed={ekip === e}
                onClick={() => {
                  setEkip(e);
                  setSayfa(0);
                }}
                className={SEKME(ekip === e)}
              >
                {e ?? "Tümü"}
              </button>
            ))}
          </KayanSecim>
          <span className="text-body-sm font-medium text-muted-foreground tabular-nums">
            {secili.length} / {EN_COK} seçili
          </span>
          <button
            type="button"
            className={DUGME}
            disabled={secili.length === 0}
            onClick={() => setSecili([])}
          >
            Seçimi temizle
          </button>
        </div>

        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-200 border-collapse text-body-md">
            <caption className="sr-only">Katılımcı listesi</caption>
            <thead>
              <tr className="text-left text-body-sm text-muted-foreground">
                <th scope="col" className="w-12 py-2 font-medium">
                  <span className="sr-only">Seç</span>
                </th>
                <th scope="col" className="py-2 font-medium">
                  Ad Soyad
                </th>
                <th scope="col" className="py-2 font-medium">
                  Ekip
                </th>
                {[
                  "Etkinlik katılımı",
                  "Aktiflik",
                  "Sprint",
                  "Ort. devam",
                  "Task",
                  "İlerleme",
                ].map((b) => (
                  <th
                    key={b}
                    scope="col"
                    className="py-2 text-right font-medium"
                  >
                    {b}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {gorunen.map((k) => {
                const sira = secili.indexOf(k.id);
                const on = sira >= 0;
                return (
                  <tr
                    key={k.id}
                    className={`border-t border-border ${on ? "bg-nav-active" : ""}`}
                  >
                    <td className="py-2.5">
                      <input
                        type="checkbox"
                        checked={on}
                        disabled={!on && dolu}
                        onChange={() => degistir(k.id)}
                        aria-label={`${k.ad} kişisini karşılaştırmaya ${on ? "çıkar" : "ekle"}`}
                        className="size-5 accent-secili disabled:opacity-40"
                      />
                    </td>
                    <td className="py-2.5 font-medium text-foreground">
                      <span className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`inline-flex size-7 shrink-0 items-center justify-center ${AVATAR} text-label font-semibold ${
                            on
                              ? `${RENKLER[sira].zemin} text-primary-foreground`
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {basHarfler(k.ad)}
                        </span>
                        {k.ad}
                      </span>
                    </td>
                    <td className="py-2.5 text-muted-foreground">
                      {k.ekip ?? "—"}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {oranYazisi(k.etkinlikOrani)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {k.aktiflik === null ? "—" : Math.round(k.aktiflik)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {k.katildigiSprint} / {n}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {oranYazisi(k.ortalamaDevam)}
                    </td>
                    <td className="py-2.5 text-right text-muted-foreground">
                      {VERI_YOK}
                    </td>
                    <td className="py-2.5 text-right text-muted-foreground">
                      {VERI_YOK}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {suzulmus.length === 0 && (
          <p className="text-body-md text-muted-foreground">
            Aramana uyan katılımcı yok.
          </p>
        )}
        <div className="flex items-center gap-2 border-t border-border pt-3">
          <span className="text-body-sm text-muted-foreground">
            {suzulmus.length
              ? `${s * SAYFA_BOYU + 1}–${Math.min(suzulmus.length, (s + 1) * SAYFA_BOYU)} / ${suzulmus.length} katılımcı`
              : "0 katılımcı"}
          </span>
          <span className="flex-1" />
          <button
            type="button"
            className={`${DUGME} w-10 px-0`}
            aria-label="Önceki sayfa"
            disabled={s === 0}
            onClick={() => setSayfa(s - 1)}
          >
            <span className="rotate-180">
              <Ikon ad="ok" className="size-4" />
            </span>
          </button>
          {Array.from({ length: sayfaSayisi }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-current={i === s ? "page" : undefined}
              onClick={() => setSayfa(i)}
              className={`min-w-9 ${SEKME(i === s)} justify-center`}
            >
              {i + 1}
            </button>
          ))}
          <button
            type="button"
            className={`${DUGME} w-10 px-0`}
            aria-label="Sonraki sayfa"
            disabled={s >= sayfaSayisi - 1}
            onClick={() => setSayfa(s + 1)}
          >
            <Ikon ad="ok" className="size-4" />
          </button>
        </div>
        {dolu && (
          <p className="text-body-sm text-muted-foreground">
            En çok 4 kişi karşılaştırılabilir. Yeni birini eklemek için seçili
            birini kaldır.
          </p>
        )}
      </section>

      {secilenler.length < 2 ? (
        <section
          className={`${KUTU} flex flex-col items-center gap-2 py-12 text-center`}
        >
          <h2 className={ALT_BASLIK}>Karşılaştırma için en az 2 kişi seç</h2>
          <p className="text-body-md text-muted-foreground">
            Yukarıdaki listeden işaretlediğin kişiler burada yan yana
            karşılaştırılır.
          </p>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className={BOLUM_BASLIGI}>Seçilenlerin karşılaştırması</h2>
            {secilenler.map((k, i) => (
              <span
                key={k.id}
                className="inline-flex h-9 items-center gap-2 border border-border bg-card pr-1 pl-1.5 text-body-sm font-medium"
              >
                <span
                  aria-hidden="true"
                  className={`size-3 shrink-0 ${RENKLER[i].zemin}`}
                />
                {k.ad}
                <button
                  type="button"
                  aria-label={`${k.ad} kişisini çıkar`}
                  onClick={() => degistir(k.id)}
                  className="inline-flex size-7 items-center justify-center text-muted-foreground hover:bg-muted"
                >
                  <Ikon ad="kapat" className="size-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_26rem]">
            <section
              aria-labelledby="ozellik-basligi"
              className={`${KUTU} flex min-w-0 flex-col gap-2`}
            >
              <h2 id="ozellik-basligi" className={BOLUM_BASLIGI}>
                Özellik karşılaştırması
              </h2>
              {/* Değerler yan yana yapışmasın: sütun en az 6rem, dar kutuda kayar. */}
              <div className="-mx-1 overflow-x-auto px-1">
                <table className="w-full min-w-136 border-collapse text-body-sm">
                  <caption className="sr-only">Özellik karşılaştırması</caption>
                  <thead>
                    <tr className="text-left text-muted-foreground">
                      <th scope="col" className="w-36 py-2 font-medium">
                        Özellik
                      </th>
                      {secilenler.map((k, i) => (
                        <th
                          key={k.id}
                          scope="col"
                          title={k.ad}
                          className="min-w-24 px-2 py-2 font-medium"
                        >
                          <span className="flex max-w-32 items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className={`size-2.5 shrink-0 ${RENKLER[i].zemin}`}
                            />
                            <span className="truncate">{k.ad}</span>
                          </span>
                        </th>
                      ))}
                      <th scope="col" className="w-32 py-2 font-medium">
                        Önde olan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {OLCUTLER.map((o) => {
                      const degerler = secilenler.map((k) =>
                        o.deger ? o.deger(k, n) : null,
                      );
                      const sayilar = degerler.filter(
                        (v): v is number => v !== null,
                      );
                      const en = sayilar.length ? Math.max(...sayilar) : null;
                      const onde = secilenler.filter(
                        (_, i) => degerler[i] === en,
                      );
                      const fark =
                        en === null || sayilar.length < 2
                          ? null
                          : en -
                            Math.max(
                              ...sayilar.filter((v) => v < en),
                              -Infinity,
                            );
                      return (
                        <tr key={o.ad} className="border-t border-border">
                          <th
                            scope="row"
                            className="py-3 text-left font-medium text-muted-foreground"
                          >
                            {o.ad}
                          </th>
                          {degerler.map((v, i) => (
                            <td key={secilenler[i].id} className="px-2 py-3">
                              <span
                                className={`block font-heading text-heading-sm whitespace-nowrap tabular-nums ${v === null ? "text-muted-foreground" : "text-foreground"}`}
                              >
                                {o.yazi(v, n)}
                              </span>
                              {v !== null && (
                                <span className="mt-1.5 block h-1.5 bg-muted">
                                  <span
                                    className={`block h-full ${RENKLER[i].zemin}`}
                                    style={{
                                      width: `${Math.min(100, o.olcek(v, n))}%`,
                                    }}
                                  />
                                </span>
                              )}
                            </td>
                          ))}
                          <td className="py-3 font-medium text-foreground">
                            {fark === null
                              ? "—"
                              : !Number.isFinite(fark) || fark === 0
                                ? "Eşit"
                                : onde
                                    .map((k) => k.ad.split(" ")[0])
                                    .join(", ")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
            <section
              aria-labelledby="profil-basligi"
              className={`${KUTU} flex flex-col gap-3`}
            >
              <div className="flex items-baseline gap-2">
                <h2 id="profil-basligi" className={`${BOLUM_BASLIGI} flex-1`}>
                  Genel profil
                </h2>
                <span className="text-body-sm text-muted-foreground">
                  0–100
                </span>
              </div>
              <Radar secilenler={secilenler} n={n} />
              <p className="text-body-sm text-muted-foreground">
                Task eksenleri veri olmadığı için çizilmez.
              </p>
            </section>
          </div>

          <Trend secilenler={secilenler} sprintAdlari={model.sprintAdlari} />

          <section
            aria-labelledby="sprintler-basligi"
            className={`${KUTU} flex min-w-0 flex-col gap-3`}
          >
            <div className="flex flex-wrap items-center gap-4">
              <h2 id="sprintler-basligi" className={`${BOLUM_BASLIGI} flex-1`}>
                Katıldığı sprintler
              </h2>
              {(["tam", "kismen", "katilmadi"] as const).map((d) => (
                <span
                  key={d}
                  className="flex items-center gap-1.5 text-body-sm text-muted-foreground"
                >
                  <span
                    aria-hidden="true"
                    className={`size-3 ${DURUMLAR[d].sinif}`}
                  />
                  {DURUMLAR[d].ad}
                </span>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-1.5 text-body-sm">
                <caption className="sr-only">Katıldığı sprintler</caption>
                <thead>
                  <tr className="text-muted-foreground">
                    <th scope="col" className="w-48" />
                    {model.sprintAdlari.map((ad) => (
                      <th key={ad} scope="col" className="font-medium">
                        {ad}
                      </th>
                    ))}
                    <th scope="col" className="font-medium">
                      Toplam
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {secilenler.map((k, si) => (
                    <tr key={k.id}>
                      <th
                        scope="row"
                        className="text-left font-medium text-foreground"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={`size-3 shrink-0 ${RENKLER[si].zemin}`}
                          />
                          <span className="truncate">{k.ad}</span>
                        </span>
                      </th>
                      {k.sprintler.map((sp) => (
                        <td
                          key={sp.ad}
                          title={`${k.ad} · ${sp.ad}: ${DURUMLAR[sp.durum].ad} · devam ${oranYazisi(sp.oran)}`}
                          className={`h-9 text-center font-semibold ${DURUMLAR[sp.durum].sinif}`}
                        >
                          {DURUMLAR[sp.durum].kisa}
                          <span className="sr-only">
                            {DURUMLAR[sp.durum].ad}
                          </span>
                        </td>
                      ))}
                      <td className="text-center font-heading text-heading-sm tabular-nums">
                        {k.katildigiSprint} / {n}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
