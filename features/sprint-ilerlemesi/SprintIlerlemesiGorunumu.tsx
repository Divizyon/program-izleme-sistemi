"use client";

import { useState } from "react";

import { AcilirSecim } from "@/components/AcilirSecim";
import { KUTU } from "@/components/gorunum";
import {
  gerideMi,
  gorunenHafta,
  haftalikArtis,
  iterasyonAdi,
  PLANDA_ESIGI,
  yuzde,
  type SprintHaftasi,
  type SquadIlerlemesi,
} from "@/lib/sprint-squad-ilerlemesi";
import { formatGunAraligi } from "@/lib/tarih";

// Sprint ilerlemesi (tuval "Sprint ilerlemesi (sprint akışı, squad seçimli)
// V1", 20.12 14.45): sprint akışı şeridi (squad seçici + hafta seçici), dört
// gösterge, squad kartları, geride / planda listeleri. Geride durumu kırmızı.

// Tuvaldeki squad paleti (01–04 sırasıyla); kartın halkası, çubuğu ve
// sütunları bu rengi kullanır. Kartın kenarında renkli çizgi yok (§1).
const RENK = [
  { zemin: "bg-squad-1", cizgi: "stroke-squad-1" },
  { zemin: "bg-squad-2", cizgi: "stroke-squad-2" },
  { zemin: "bg-squad-3", cizgi: "stroke-squad-3" },
  { zemin: "bg-squad-4", cizgi: "stroke-squad-4" },
] as const;
const renk = (i: number) => RENK[i % RENK.length];

/**
 * Bekleyen iş her grafikte squad'ın kendi renginin soluk tonu: ayrı bir renk
 * hem grafikte karşılıksız kalıyordu hem 4. squad'ın rengiyle karışıyordu.
 */
const BEKLEYEN_TONU = "opacity-40";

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
  /** Gelinen hafta: sonrası şeritte ve grafiklerde yer almaz. */
  varsayilan: number;
}) {
  // Varsayılan squad: programı en uzun olan (bütün haftalar seçilebilir).
  // Squad seçimi şeridin haftalarını belirler (tuval).
  const [secili, setSecili] = useState(() =>
    String(
      squadlar.reduce((a, s) => (s.haftaSayisi > a.haftaSayisi ? s : a)).id,
    ),
  );
  const [wSecim, setW] = useState(varsayilan);
  const S = squadlar.find((s) => String(s.id) === secili) ?? squadlar[0];
  const nSel = gorunenHafta(S, varsayilan);
  const w = Math.min(wSecim, nSel - 1);
  const seridi = haftalar.slice(0, nSel);
  // Seçili haftada programı süren squadlar; işi biten squad ekrandan çıkar.
  const etkin = squadlar.filter((s) => w < s.haftaSayisi);
  const solo = etkin.length === 1;
  // Çok geniş ekranda listeler sağa geçer: iki liste iki squad sırasına oturur.
  // Tek sıra squad varsa altta yan yana kalır.
  const yanda = etkin.length > 2;
  const renkSirasi = (s: SquadIlerlemesi) => squadlar.indexOf(s);

  // Üstteki dört kutu seçili squad'ın verisi (seçili haftaya kadar birikimli).
  const toplam = S.toplam;
  const tamam = S.tamamlanan[w];
  const eksik = Math.max(0, S.plan[w] - S.tamamlanan[w]);
  const seciliGeride = gerideMi(S, w);
  const geride = etkin
    .filter((s) => gerideMi(s, w))
    .sort(
      (a, b) => b.plan[w] - b.tamamlanan[w] - (a.plan[w] - a.tamamlanan[w]),
    );
  const planda = etkin.filter((s) => !gerideMi(s, w));
  const enBuyuk = Math.max(
    1,
    ...etkin.flatMap((s) =>
      haftalar
        .slice(0, gorunenHafta(s, varsayilan))
        .map((_, g) =>
          Math.max(haftalikArtis(s.plan, g), haftalikArtis(s.tamamlanan, g)),
        ),
    ),
  );
  const gostergeler = [
    {
      ad: "Toplam iş",
      deger: String(toplam),
      birim: "iş",
      alt: S.ad,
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
      ad: "Geride iş",
      deger: String(seciliGeride ? eksik : 0),
      birim: "iş",
      alt: seciliGeride ? `Planın %${ESIK}'ının altında` : "Planda",
    },
  ];

  return (
    <>
      <section
        aria-label="Sprint akışı"
        className={`${KUTU} @container rounded-sprint! p-3!`}
      >
        <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center">
          <div className="flex shrink-0 items-center gap-1 pl-2 @3xl:w-44">
            <span className={`${UST_ETIKET} flex-1 text-foreground`}>
              SPRINT AKIŞI
            </span>
            <AcilirSecim
              yalnizOk
              className="rounded-sprint"
              aria-label="Squad seç"
              secenekler={squadlar.map((s) => ({
                deger: String(s.id),
                etiket: `${s.ad} · ${s.haftaSayisi} hafta`,
              }))}
              deger={String(S.id)}
              degisince={setSecili}
            />
          </div>
          <div className="sp-akis min-w-0 flex-1">
            {seridi.map((h, g) => (
              <button
                key={h.id}
                type="button"
                aria-pressed={w === g}
                title={formatGunAraligi(h.baslangic, h.bitis)}
                onClick={() => setW(g)}
                className={`sp-iterasyon flex min-w-0 items-center rounded-sprint px-1.5 py-2 text-left @3xl:px-2.5 ${
                  w === g ? "bg-menu-secili" : ""
                }`}
              >
                <span className="max-w-full truncate font-heading text-body-sm font-bold text-foreground">
                  {iterasyonAdi(h.ad)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {gostergeler.map((k, i) => (
          <section
            key={k.ad}
            aria-label={k.ad}
            className={`${KUTU} flex flex-col justify-center gap-0.5 rounded-sprint! px-4.5! py-2.5!`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <span className="sp-gosterge-ad text-muted-foreground">{k.ad}</span>
            <span className="sp-gosterge-deger text-foreground tabular-nums">
              {k.deger}
              <span className="ml-1.5 font-sans text-body-sm font-medium text-muted-foreground">
                {k.birim}
              </span>
            </span>
            <span className="text-body-sm text-muted-foreground">{k.alt}</span>
          </section>
        ))}
      </div>

      {/* Yanda: squad kartları ve listeler aynı ızgaradadır; sıralar eşit
          yükseklikte olduğu için bütün kartlar aynı hizada başlar ve biter. */}
      <div
        className={`grid gap-3 ${
          solo
            ? "2xl:grid-cols-[minmax(0,1fr)_360px]"
            : yanda
              ? "2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_360px] 2xl:grid-rows-(--satirlar)"
              : ""
        }`}
        style={
          {
            "--satirlar": `repeat(${Math.ceil(etkin.length / 2)}, 1fr)`,
          } as React.CSSProperties
        }
      >
        <div
          className={`grid gap-3 ${solo ? "" : "lg:grid-cols-2"} ${yanda ? "2xl:contents" : ""}`}
        >
          {etkin.map((s) => (
            <SquadKarti
              key={s.id}
              s={s}
              i={renkSirasi(s)}
              w={w}
              haftalar={haftalar.slice(0, gorunenHafta(s, varsayilan))}
              enBuyuk={enBuyuk}
              solo={solo}
            />
          ))}
        </div>
        {/* Geride ve planda olanlar yan yana, squad kartlarıyla aynı hizada; çok
            geniş ekranda sağ sütunda, her biri bir squad sırasının yanında. */}
        <div
          className={`flex flex-col gap-3 ${solo ? "2xl:*:last:grow" : "lg:grid lg:grid-cols-2"} ${yanda ? "2xl:contents" : ""}`}
        >
          {(!solo || geride.length > 0) && (
            <Liste
              baslik="Geride olan squadlar"
              aciklama={`Seçili haftanın planının %${ESIK}'ının altında kalanlar`}
              bos="Bu hafta geride kalan squad yok"
              squadlar={geride}
              tum={squadlar}
              w={w}
              geride
              yer={yanda ? "2xl:col-start-3 2xl:row-start-1" : ""}
            />
          )}
          {(!solo || planda.length > 0) && (
            <Liste
              baslik="Planda olan squadlar"
              aciklama={`Seçili haftanın planının %${ESIK}'ına ulaşanlar`}
              bos="Bu hafta planda olan squad yok"
              squadlar={planda}
              tum={squadlar}
              w={w}
              yer={
                yanda ? "2xl:col-start-3 2xl:row-start-2 2xl:-row-end-1" : ""
              }
            />
          )}
          {solo && (
            <HaftaHaftaDurum
              s={etkin[0]}
              i={renkSirasi(etkin[0])}
              w={w}
              haftalar={haftalar}
            />
          )}
        </div>
      </div>
    </>
  );
}

/** Tek squad kalınca: seçili haftaya kadar her haftanın planı ve tamamlananı. */
function HaftaHaftaDurum({
  s,
  i,
  w,
  haftalar,
}: {
  s: SquadIlerlemesi;
  i: number;
  w: number;
  haftalar: readonly SprintHaftasi[];
}) {
  const r = renk(i);
  return (
    <section
      aria-label="Hafta hafta durum"
      className={`${KUTU} flex flex-col gap-2.5 rounded-sprint!`}
    >
      <h2 className="font-heading text-heading-md font-bold text-foreground">
        Hafta hafta durum
      </h2>
      <p className="-mt-1.5 text-label text-muted-foreground">
        Seçili haftaya kadar plan ve tamamlanan iş
      </p>
      <ul className="flex flex-col">
        {haftalar.slice(0, w + 1).map((h, g) => {
          const p = s.plan[g];
          const d = s.tamamlanan[g];
          const lt = gerideMi(s, g);
          return (
            <li
              key={h.id}
              className="grid grid-cols-[78px_minmax(0,1fr)_74px] items-center gap-3 border-t border-border py-2.5"
            >
              <div className="flex flex-col items-start gap-0.5">
                <b className="font-heading text-body-sm font-bold text-foreground">
                  {g + 1}. hafta
                </b>
                <Durum geride={lt} metin={lt ? `-${p - d} iş` : "Planda"} />
              </div>
              <div
                className="relative h-2.5 rounded-sprint bg-muted"
                aria-hidden="true"
              >
                <i
                  className={`absolute inset-0 block rounded-sprint ${r.zemin} ${BEKLEYEN_TONU}`}
                />
                <i
                  className={`absolute inset-y-0 left-0 block rounded-sprint ${r.zemin}`}
                  style={{ width: `${s.toplam ? (d / s.toplam) * 100 : 0}%` }}
                />
                <i
                  className="absolute -inset-y-1 block w-0.5 bg-foreground"
                  style={{ left: `${s.toplam ? (p / s.toplam) * 100 : 0}%` }}
                />
              </div>
              <span className="text-right text-label text-muted-foreground tabular-nums">
                <b className="text-foreground">{d}</b> / {p}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Geride kırmızı tonlu (tuval, squad seçimli V1); yazı DESIGN_RULES §4 gereği koyu. */
const GERIDE_ROZET =
  "bg-destructive-subtle text-foreground ring-1 ring-destructive/50 ring-inset";

/** Durum etiketi: geride kırmızı, planda krem (tuval). */
function Durum({ geride, metin }: { geride: boolean; metin: string }) {
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center rounded-sprint px-2.5 text-body-sm font-semibold whitespace-nowrap ${
        geride
          ? `${GERIDE_ROZET} font-bold`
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
  solo = false,
}: {
  s: SquadIlerlemesi;
  i: number;
  w: number;
  haftalar: readonly SprintHaftasi[];
  enBuyuk: number;
  /** Ekranda tek squad kaldığında büyük halka ve sütunlar (tuval). */
  solo?: boolean;
}) {
  const geride = gerideMi(s, w);
  // 5 haftadan uzun programda yarım kartta sütunlar daralır (tuval "d8").
  const sik = haftalar.length > 5 && !solo;
  const fark = s.plan[w] - s.tamamlanan[w];
  const oran = yuzde(s.tamamlanan[w], s.toplam);
  const r = renk(i);
  return (
    <section
      aria-labelledby={`squad-${s.id}`}
      className={`${KUTU} flex min-w-0 flex-col gap-2 rounded-sprint! px-4.5! pt-3.5! pb-3!`}
      style={{ animationDelay: `${i * 90}ms` }}
    >
      <div className="flex items-start gap-2.5">
        <div className="flex min-w-0 flex-1 flex-col gap-px">
          <span className={`${UST_ETIKET} text-menu-secili-yazi`}>
            SQUAD {kod(s.id)}
          </span>
          <h2 id={`squad-${s.id}`} className="sp-squad-ad text-foreground">
            {s.ad}
          </h2>
        </div>
        <Durum
          geride={geride}
          metin={geride ? `Geride · -${fark} iş` : "Planda"}
        />
      </div>
      <div className={`flex items-center ${solo ? "gap-9" : "gap-4.5"}`}>
        <svg
          viewBox="0 0 120 120"
          className={`shrink-0 ${solo ? "size-50" : "size-28"}`}
          role="img"
          aria-label={`${s.ad}: ${s.tamamlanan[w]} / ${s.toplam} iş tamamlandı, ${s.toplam - s.tamamlanan[w]} iş bekliyor`}
        >
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            strokeWidth="12"
            className={
              oran === null ? "stroke-muted" : `${r.cizgi} ${BEKLEYEN_TONU}`
            }
          />
          {oran !== null && oran > 0 && (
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
        <dl
          className={`flex min-w-0 flex-1 flex-col text-foreground ${solo ? "max-w-90 gap-4 text-body-md" : "gap-2 text-body-sm"}`}
        >
          {(
            [
              ["Tamamlanan", s.tamamlanan[w], r.zemin],
              [
                "Bekleyen",
                s.toplam - s.tamamlanan[w],
                `${r.zemin} ${BEKLEYEN_TONU}`,
              ],
              // Toplam halkanın bütünü; ayrı rengi yok, yalnız hizası korunur.
              ["Toplam iş", s.toplam, ""],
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
          <i aria-hidden="true" className={`size-2.5 ${r.zemin}`} />
          Tamamlanan
        </span>
        <span className="flex items-center gap-1.5">
          <i
            aria-hidden="true"
            className={`geride-tarama size-2.5 ${r.zemin}`}
          />
          Geride
        </span>
      </div>
      <div
        className={`grid grid-rows-1 pt-4 ${solo ? "h-72" : "min-h-28 grow"} ${sik ? "gap-1.5" : "gap-3"}`}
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
              <div
                className={`flex min-h-0 flex-1 items-end justify-center border-b border-border ${sik ? "gap-0.5" : "gap-1.5"}`}
              >
                <i
                  title={`Plan: ${pv}`}
                  className={`block origin-bottom rounded-t-sprint ${sik ? "w-3.5" : "w-5.5"} bg-border motion-safe:animate-sutun-yuksel`}
                  style={{
                    height: `${(pv / enBuyuk) * 100}%`,
                    animationDelay: `${g * 90 + 300}ms`,
                  }}
                />
                <i
                  title={`Tamamlanan: ${dv}`}
                  className={`relative block origin-bottom ${sik ? "w-3.5" : "w-5.5"} rounded-t-sprint motion-safe:animate-sutun-yuksel ${r.zemin} ${lt ? "geride-tarama" : ""}`}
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
  yer = "",
}: {
  baslik: string;
  aciklama: string;
  bos: string;
  squadlar: readonly SquadIlerlemesi[];
  tum: readonly SquadIlerlemesi[];
  w: number;
  geride?: boolean;
  /** Izgaradaki yer sınıfları. */
  yer?: string;
}) {
  return (
    <section
      aria-label={baslik}
      className={`${KUTU} flex flex-col gap-3 rounded-sprint! ${yer}`}
    >
      <div className="flex items-center gap-2.5">
        <h2 className="flex-1 font-heading text-heading-md font-bold text-foreground">
          {baslik}
        </h2>
        <span
          className={`inline-flex h-6 min-w-6 items-center justify-center rounded-sprint px-1.5 sp-sayac ${
            geride && squadlar.length
              ? GERIDE_ROZET
              : "bg-menu-alt-secili text-menu-secili-yazi"
          }`}
        >
          {squadlar.length}
        </span>
      </div>
      <p className="-mt-1.5 text-label text-muted-foreground">{aciklama}</p>
      {squadlar.length === 0 ? (
        <p className="flex grow items-center justify-center border border-dashed border-border p-4 text-center text-body-sm text-muted-foreground">
          {bos}
        </p>
      ) : (
        <ul className="flex grow flex-col gap-3">
          {squadlar.map((s) => {
            const d = s.tamamlanan[w];
            const p = s.plan[w];
            const r = renk(tum.indexOf(s));
            return (
              <li
                key={s.id}
                className="ic-kutu flex max-h-28 grow flex-col justify-center gap-2 rounded-sprint border border-border bg-muted px-3 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <b className="min-w-0 flex-1 font-heading text-heading-sm font-bold text-foreground">
                    {s.ad}
                  </b>
                  <Durum
                    geride={geride}
                    metin={geride ? `-${p - d} iş` : "Planda"}
                  />
                </div>
                <div
                  className="relative h-2.5 rounded-sprint bg-card"
                  aria-hidden="true"
                >
                  <i
                    className={`absolute inset-0 block rounded-sprint ${r.zemin} ${BEKLEYEN_TONU}`}
                  />
                  <i
                    className={`absolute inset-y-0 left-0 block origin-left rounded-sprint motion-safe:animate-cubuk-dol ${r.zemin}`}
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
