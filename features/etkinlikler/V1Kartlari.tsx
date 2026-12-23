"use client";

import { useState } from "react";

import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import {
  ekipKirilimi,
  katilimToplamlari,
  OZET_METINLERI,
  type OzetEtkinligi,
} from "@/lib/etkinlik-katilim-ozeti";
import { yuzdeMetni } from "@/lib/etkinlik-katilimi";

import type { PlanOzeti, TurKatilimi } from "./etkinlikler";

// Etkinlikler V1'in sağ sütun kartları (tasarım: Program İzleme navigasyonu ·
// Etkinlikler, 20 Aralık). Sayılar mevcut hesaplardan gelir (planOzeti,
// katilimToplamlari, ekipKirilimi); burada yalnız çizilir.

const BOS = "Veri yok";

export function PlanKarti({
  ozet,
  not,
}: {
  ozet: PlanOzeti;
  /** "Ay tamamlandı" · "20 Aralık itibarıyla" · "Ay henüz başlamadı" */
  not: string;
}) {
  const oran = ozet.planlanan ? (ozet.gerceklesen / ozet.planlanan) * 100 : 0;
  return (
    <section
      aria-labelledby="plan-karti"
      className={`${KUTU} flex flex-col gap-4`}
    >
      <h2 id="plan-karti" className={BOLUM_BASLIGI}>
        Planlanan ve gerçekleşen
      </h2>
      {ozet.planlanan === 0 ? (
        <p className="text-body-md text-muted-foreground">Bu ay etkinlik yok</p>
      ) : (
        <div className="flex flex-1 items-center gap-5">
          <svg
            viewBox="0 0 120 120"
            className="size-36 shrink-0 -rotate-90"
            role="img"
            aria-label={`Gerçekleşen ${ozet.gerceklesen}, planlanan ${ozet.planlanan}`}
          >
            <circle
              cx="60"
              cy="60"
              r="46"
              pathLength={100}
              fill="none"
              strokeWidth="18"
              className="stroke-muted"
            />
            <circle
              cx="60"
              cy="60"
              r="46"
              pathLength={100}
              fill="none"
              strokeWidth="18"
              strokeDasharray={`${oran} 100`}
              className="stroke-grafik"
            />
            <text
              x="60"
              y="60"
              transform="rotate(90 60 60)"
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-foreground font-heading text-heading-md tabular-nums"
            >
              {ozet.gerceklesen}/{ozet.planlanan}
            </text>
          </svg>
          <dl className="flex flex-col gap-3">
            {(
              [
                ["Gerçekleşen", ozet.gerceklesen, "bg-grafik"],
                ["Planlanan", ozet.planlanan, "bg-muted"],
              ] as const
            ).map(([ad, deger, zemin]) => (
              <div key={ad} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 size-3 shrink-0 ${zemin}`}
                />
                <div>
                  <dt className="text-body-sm text-muted-foreground">{ad}</dt>
                  <dd className="font-heading text-heading-lg text-foreground tabular-nums">
                    {deger}
                  </dd>
                </div>
              </div>
            ))}
            <p className="text-body-sm text-muted-foreground">{not}</p>
          </dl>
        </div>
      )}
    </section>
  );
}

/**
 * Yarım daire gösterge: tür başına katılım oranı (kayıt → katılan). Yay
 * çizilerek gelir; fare üzerindeyken kalınlaşır, ortasındaki değer büyük yazar.
 * Yay, ad ve etkinlik sayısı bütün türlerde aynı satırda hizalıdır (subgrid).
 */
function Gosterge({
  tur,
  uzerinde,
  solgun,
  kutuYeri,
  genis,
  onUzeri,
}: {
  tur: TurKatilimi;
  uzerinde: boolean;
  /** Başka bir tür öne çıkmışken. */
  solgun: boolean;
  kutuYeri: string;
  genis: boolean;
  onUzeri: (uzerinde: boolean) => void;
}) {
  const kalinlik = uzerinde ? 19 : 14;
  // Sprintte oran yok, katılan sayısı; kaydı olmayan türde "Kayıt yok" (T10.3).
  const metin =
    tur.sprintKatilan !== null
      ? String(tur.sprintKatilan)
      : tur.oran !== null
        ? yuzdeMetni(tur.oran)
        : tur.gerceklesenler.length > 0
          ? "Kayıt yok"
          : "—";
  return (
    <li
      onPointerEnter={() => onUzeri(true)}
      onPointerLeave={() => onUzeri(false)}
      data-acik={uzerinde}
      className={`relative row-span-3 grid min-w-0 grid-cols-1 grid-rows-subgrid justify-items-center transition-opacity duration-200 motion-reduce:transition-none ${
        solgun ? "opacity-40" : ""
      }`}
    >
      <svg
        viewBox="0 0 120 68"
        className={`w-full max-w-28 overflow-visible ${genis ? "@3xl:max-w-36" : ""}`}
        role="img"
        aria-label={`${tur.grup.ad}: ${metin === "—" ? BOS : metin}${tur.sprintKatilan !== null ? " katılan" : ""}`}
      >
        <path
          d="M10 62 A50 50 0 0 1 110 62"
          pathLength={100}
          fill="none"
          strokeWidth={kalinlik}
          className="grafik-parcasi stroke-muted"
        />
        {tur.oran !== null && (
          <path
            d="M10 62 A50 50 0 0 1 110 62"
            pathLength={100}
            fill="none"
            key={tur.oran}
            strokeWidth={kalinlik}
            strokeDasharray={`${Math.min(100, tur.oran)} 100`}
            className={`grafik-parcasi motion-safe:animate-halka-ciz ${tur.grup.cizgi}`}
          />
        )}
        <text
          x="60"
          y="58"
          textAnchor="middle"
          className="fill-foreground font-heading text-heading-sm tabular-nums"
        >
          {metin}
        </text>
      </svg>
      <span className="text-center font-heading text-heading-sm text-foreground">
        {tur.grup.ad}
      </span>
      <span className="text-body-sm whitespace-nowrap text-muted-foreground">
        {tur.gerceklesenler.length} etkinlik
        <span className="sr-only">
          {tur.gerceklesenler.length > 0 &&
            `: ${tur.gerceklesenler.join(", ")}`}
        </span>
      </span>
      {uzerinde && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-full z-10 pt-1 ${kutuYeri}`}
        >
          <div className="ic-kutu flex w-max max-w-56 flex-col gap-0.5 rounded-md border border-border bg-card px-3 py-2 shadow-md motion-safe:animate-belir">
            <span className="text-label font-normal text-muted-foreground">
              {tur.grup.ad} ·{" "}
              {tur.sprintKatilan !== null ? "katılan" : "katılım oranı"}
            </span>
            <span className="font-heading text-heading-lg font-semibold text-foreground tabular-nums">
              {metin === "—" ? BOS : metin}
            </span>
          </div>
        </div>
      )}
    </li>
  );
}

export function KatilimOzetiKarti({
  turlar: tumTurler,
  ozetler,
  sprintli = true,
  genis = false,
}: {
  turlar: readonly TurKatilimi[];
  ozetler: readonly OzetEtkinligi[];
  /** Program sprint düzeninde mi; değilse sprint göstergesi çıkmaz. */
  sprintli?: boolean;
  /** Tam genişlikte kart: toplamlar göstergelerin yanında. */
  genis?: boolean;
}) {
  const turlar = sprintli
    ? tumTurler
    : tumTurler.filter((t) => t.grup.kod !== "sprint");
  const t = katilimToplamlari(ozetler);
  const [uzeri, setUzeri] = useState<string | null>(null);
  return (
    <section
      aria-labelledby="katilim-ozeti-karti"
      className={`${KUTU} flex flex-1 flex-col gap-3 ${genis ? "@container" : ""}`}
    >
      <h2 id="katilim-ozeti-karti" className={BOLUM_BASLIGI}>
        Katılım özeti
      </h2>
      <div
        className={
          genis
            ? "flex flex-1 flex-col gap-3 @lg:flex-row @lg:items-center @lg:gap-6"
            : "contents"
        }
      >
        <ul
          className={`grid gap-x-2.5 gap-y-1.5 ${sprintli ? "grid-cols-4" : "grid-cols-3"} ${genis ? "min-w-0 @lg:flex-1" : ""}`}
        >
          {turlar.map((tur, i) => (
            <Gosterge
              key={tur.grup.kod}
              tur={tur}
              uzerinde={uzeri === tur.grup.kod}
              solgun={uzeri !== null && uzeri !== tur.grup.kod}
              kutuYeri={
                i === 0
                  ? "left-0"
                  : i === turlar.length - 1
                    ? "right-0"
                    : "left-1/2 -translate-x-1/2"
              }
              genis={genis}
              onUzeri={(b) => setUzeri(b ? tur.grup.kod : null)}
            />
          ))}
        </ul>
        <dl
          className={`mt-auto flex flex-col text-body-md text-foreground ${genis ? "@lg:mt-0 @lg:w-56 @lg:border-b @lg:border-border @3xl:w-72" : ""}`}
        >
          <div className="flex items-center gap-2.5 border-t border-border py-2.5">
            <dt>{sprintli ? "Toplam kayıt (sprint dışı)" : "Toplam kayıt"}</dt>
            <dd className="ml-auto font-heading text-heading-sm tabular-nums">
              {t.sprintDisiKayit > 0 ? t.sprintDisiKayit : "—"}
            </dd>
          </div>
          <div className="flex items-center gap-2.5 border-t border-border py-2.5">
            <dt>Genel katılım oranı</dt>
            <dd className="ml-auto font-heading text-heading-sm tabular-nums">
              {t.genelOran === null ? "—" : yuzdeMetni(t.genelOran)}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

/**
 * Ekip kırılımı halkaları (PO tasarımı, 21 Aralık): tepeden saat yönünde
 * açılan iç içe yaylar; en çok katılan ekibin yayı 300°, ötekiler orantılı.
 * Yayın tepesinden ekip adına kesik çizgi; ucunda sayı yazmaz. Yaylar çizilerek
 * gelir; fare bir ekibin yayına ya da adına gelince o ekip öne çıkar, sayısı
 * halkaların ortasında büyük yazar.
 */
const MX = 108;
const MY = 122;
const HALKA_DIS = 100;
const HALKA_ARASI = 20;
const HALKA_EN_GENIS = 300;
const HALKA_RENKLERI = [
  "stroke-grafik",
  "stroke-chart-2",
  "stroke-chart-3",
  "stroke-muted-foreground",
] as const;
/** Halkaların listedeki işareti; sırası HALKA_RENKLERI ile aynı. */
const HALKA_ZEMINLERI = [
  "bg-grafik",
  "bg-chart-2",
  "bg-chart-3",
  "bg-muted-foreground",
] as const;

/** Tepeden (12 yönü) saat yönünde `aci` derecedeki nokta. */
function noktasi(r: number, aci: number) {
  const rad = ((aci - 90) * Math.PI) / 180;
  return { x: MX + r * Math.cos(rad), y: MY + r * Math.sin(rad) };
}

function yay(r: number, aci: number) {
  const uc = noktasi(r, Math.max(aci, 0.5));
  return `M${MX} ${MY - r} A${r} ${r} 0 ${aci > 180 ? 1 : 0} 1 ${uc.x.toFixed(1)} ${uc.y.toFixed(1)}`;
}

/** Ekip başına katılan, iç içe halkalar: sprintli programda yalnız sprint etkinlikleri. */
export function EkipKirilimiKarti({
  ozetler,
  ekipAdlari,
  sprintli = true,
  genis = false,
}: {
  ozetler: readonly OzetEtkinligi[];
  ekipAdlari: Readonly<Record<string, string>>;
  /** Program sprint düzeninde mi; değilse bütün etkinlikler sayılır. */
  sprintli?: boolean;
  /** Tam genişlikte kart: halkalar solda, ekipler ve sayıları sağda. */
  genis?: boolean;
}) {
  const kirilim = ekipKirilimi(
    ozetler,
    new Map(Object.entries(ekipAdlari)),
    sprintli ? "sprint" : "hepsi",
  );
  // Ekibi bilinmeyen katılımlar listelenmez (22 Aralık); yalnız ekipler.
  const satirlar =
    kirilim.durum === "var"
      ? kirilim.satirlar.filter((s) => s.ekipId !== null)
      : [];
  const enCok = Math.max(1, ...satirlar.map((s) => s.katilan));
  const [uzeri, setUzeri] = useState<number | null>(null);
  // Halkalar dıştan içe; sığmayan ekip yalnız altta yazıyla kalır.
  const halkalar = satirlar.slice(0, HALKA_RENKLERI.length);
  const one = uzeri === null ? undefined : halkalar[uzeri];
  return (
    <section
      aria-labelledby="ekip-kirilimi-karti"
      className={`${KUTU} flex min-w-0 flex-col gap-3`}
    >
      <h2 id="ekip-kirilimi-karti" className={BOLUM_BASLIGI}>
        Ekip kırılımı
      </h2>
      {kirilim.durum === "sprint_yok" || satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          {!sprintli
            ? "Bu ay etkinliğe katılım yok"
            : kirilim.durum === "sprint_yok"
              ? OZET_METINLERI.sprintYok
              : "Bu ay sprint etkinliğine katılım yok"}
        </p>
      ) : genis ? (
        <div className="flex flex-1 flex-wrap items-center gap-x-8 gap-y-4">
          <svg
            // Ay değişince yaylar yeniden çizilir.
            key={halkalar.map((s) => `${s.ekipId}:${s.katilan}`).join()}
            viewBox="-2 12 220 220"
            className="size-36 shrink-0 overflow-visible"
            role="img"
            aria-label={satirlar.map((s) => `${s.ad} ${s.katilan}`).join(", ")}
          >
            {halkalar.map((s, i) => (
              <path
                key={s.ekipId}
                d={yay(
                  HALKA_DIS - i * HALKA_ARASI,
                  (s.katilan / enCok) * HALKA_EN_GENIS,
                )}
                onPointerEnter={() => setUzeri(i)}
                onPointerLeave={() => setUzeri(null)}
                fill="none"
                pathLength={1}
                strokeWidth={uzeri === i ? 17 : 13}
                strokeLinecap="round"
                style={{ animationDelay: `${i * 120}ms` }}
                className={`eo-yol grafik-parcasi ${HALKA_RENKLERI[i]} ${
                  one !== undefined && uzeri !== i ? "opacity-40" : ""
                }`}
              />
            ))}
            <text
              x={MX}
              y={MY}
              textAnchor="middle"
              dominantBaseline="central"
              pointerEvents="none"
              className="fill-foreground font-heading text-heading-lg font-semibold tabular-nums"
            >
              {one?.katilan ?? satirlar.reduce((t, s) => t + s.katilan, 0)}
            </text>
          </svg>
          <ul className="flex min-w-48 flex-1 flex-col text-body-md text-foreground">
            {satirlar.map((s, i) => (
              <li
                key={s.ekipId}
                onPointerEnter={() => setUzeri(i)}
                onPointerLeave={() => setUzeri(null)}
                className={`flex items-center gap-2.5 border-b border-border py-1.5 transition-opacity duration-200 last:border-b-0 motion-reduce:transition-none ${
                  one !== undefined && uzeri !== i ? "opacity-40" : ""
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-2.5 shrink-0 ${HALKA_ZEMINLERI[i] ?? "bg-muted"}`}
                />
                <span className="min-w-0 flex-1">{s.ad}</span>
                <span className="text-body-sm text-muted-foreground">
                  <span className="font-heading text-heading-sm text-foreground tabular-nums">
                    {s.katilan}
                  </span>{" "}
                  katılan
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <svg
            // Ay değişince yaylar yeniden çizilir.
            key={halkalar.map((s) => `${s.ekipId}:${s.katilan}`).join()}
            viewBox="0 0 400 240"
            className="my-auto block h-auto w-full overflow-visible"
            role="img"
            aria-label={satirlar.map((s) => `${s.ad} ${s.katilan}`).join(", ")}
          >
            {halkalar.map((s, i) => {
              const r = HALKA_DIS - i * HALKA_ARASI;
              const aci = (s.katilan / enCok) * HALKA_EN_GENIS;
              const etiketY = 40 + i * 48;
              const renk = HALKA_RENKLERI[i];
              const uzerinde = one !== undefined && uzeri === i;
              const gecikme = { animationDelay: `${i * 120}ms` };
              return (
                <g
                  key={s.ekipId ?? "yok"}
                  onPointerEnter={() => setUzeri(i)}
                  onPointerLeave={() => setUzeri(null)}
                  className={`grafik-parcasi ${
                    one !== undefined && !uzerinde ? "opacity-40" : ""
                  }`}
                >
                  {/* Yakalama alanı: yay ve ekip adı, görünmez. */}
                  <path
                    d={yay(r, aci)}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={HALKA_ARASI}
                  />
                  <rect
                    x="246"
                    y={etiketY - 20}
                    width="154"
                    height="40"
                    fill="transparent"
                  />
                  <path
                    d={`M${MX + 6} ${MY - r} L${MX + 50 + i * 10} ${MY - r} L250 ${etiketY} L266 ${etiketY}`}
                    fill="none"
                    strokeWidth={uzerinde ? 2.5 : 1.5}
                    strokeDasharray="5 4"
                    pointerEvents="none"
                    className={`grafik-parcasi ${renk}`}
                  />
                  <path
                    d={yay(r, aci)}
                    fill="none"
                    pathLength={1}
                    strokeWidth={uzerinde ? 17 : 12}
                    strokeLinecap="round"
                    style={gecikme}
                    className={`eo-yol grafik-parcasi ${renk}`}
                  />
                  <text
                    x="274"
                    y={etiketY}
                    dominantBaseline="central"
                    className="fill-foreground text-body-md font-semibold"
                  >
                    {s.ad}
                  </text>
                </g>
              );
            })}
            {one && (
              <g pointerEvents="none" className="motion-safe:animate-belir">
                <text
                  x={MX}
                  y={MY - 5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-foreground font-heading text-heading-lg font-semibold tabular-nums"
                >
                  {one.katilan}
                </text>
                <text
                  x={MX}
                  y={MY + 15}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-muted-foreground text-label"
                >
                  katılan
                </text>
              </g>
            )}
          </svg>
          {satirlar.length > halkalar.length && (
            <ul className="flex flex-col gap-1 text-body-sm text-foreground">
              {satirlar.slice(halkalar.length).map((s) => (
                <li key={s.ekipId ?? "yok"} className="flex items-center gap-2">
                  <span className="truncate">{s.ad}</span>
                  <span className="ml-auto pl-2 font-medium tabular-nums">
                    {s.katilan}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
