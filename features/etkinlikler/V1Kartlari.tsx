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
        <div className="flex items-center gap-5">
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
              className="stroke-chart-1"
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
                ["Gerçekleşen", ozet.gerceklesen, "bg-chart-1"],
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

/** Yarım daire gösterge: tür başına katılım oranı (kayıt → katılan). */
function Gosterge({ tur }: { tur: TurKatilimi }) {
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
    <li className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
      <svg
        viewBox="0 0 120 68"
        className="w-full max-w-28"
        role="img"
        aria-label={`${tur.grup.ad}: ${metin === "—" ? BOS : metin}${tur.sprintKatilan !== null ? " katılan" : ""}`}
      >
        <path
          d="M10 62 A50 50 0 0 1 110 62"
          pathLength={100}
          fill="none"
          strokeWidth="14"
          className="stroke-muted"
        />
        {tur.oran !== null && (
          <path
            d="M10 62 A50 50 0 0 1 110 62"
            pathLength={100}
            fill="none"
            strokeWidth="14"
            strokeDasharray={`${Math.min(100, tur.oran)} 100`}
            className={tur.grup.cizgi}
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
      <span
        className="text-body-sm text-muted-foreground"
        title={tur.gerceklesenler.join("\n") || "Etkinlik yok"}
      >
        {tur.gerceklesenler.length} etkinlik
        {tur.sprintKatilan !== null && " · katılan"}
      </span>
    </li>
  );
}

export function KatilimOzetiKarti({
  turlar,
  ozetler,
}: {
  turlar: readonly TurKatilimi[];
  ozetler: readonly OzetEtkinligi[];
}) {
  const t = katilimToplamlari(ozetler);
  return (
    <section
      aria-labelledby="katilim-ozeti-karti"
      className={`${KUTU} flex flex-col gap-3`}
    >
      <h2 id="katilim-ozeti-karti" className={BOLUM_BASLIGI}>
        Katılım özeti
      </h2>
      <ul className="flex justify-evenly gap-2.5">
        {turlar.map((tur) => (
          <Gosterge key={tur.grup.kod} tur={tur} />
        ))}
      </ul>
      <dl className="flex flex-col text-body-md text-foreground">
        <div className="flex items-center gap-2.5 border-t border-border py-2.5">
          <dt>Toplam kayıt (sprint dışı)</dt>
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
    </section>
  );
}

/**
 * Ekip kırılımı halkaları (PO tasarımı, 21 Aralık): tepeden saat yönünde
 * açılan iç içe yaylar; en çok katılan ekibin yayı 300°, ötekiler orantılı.
 * Yayın ucunda sayı, tepesinden ekip adına kesik çizgi.
 */
const MX = 108;
const MY = 122;
const HALKA_DIS = 100;
const HALKA_ARASI = 20;
const HALKA_EN_GENIS = 300;
const HALKA_RENKLERI = [
  { cizgi: "stroke-grafik", dolgu: "fill-grafik" },
  { cizgi: "stroke-chart-1", dolgu: "fill-chart-1" },
  { cizgi: "stroke-chart-7", dolgu: "fill-chart-7" },
  { cizgi: "stroke-muted-foreground", dolgu: "fill-muted-foreground" },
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

/** Sprint etkinliklerinde ekip başına katılan; iç içe halkalar. */
export function EkipKirilimiKarti({
  ozetler,
  ekipAdlari,
}: {
  ozetler: readonly OzetEtkinligi[];
  ekipAdlari: Readonly<Record<string, string>>;
}) {
  const kirilim = ekipKirilimi(ozetler, new Map(Object.entries(ekipAdlari)));
  // Ekibi bilinmeyen katılımlar listelenmez (22 Aralık); yalnız ekipler.
  const satirlar =
    kirilim.durum === "var"
      ? kirilim.satirlar.filter((s) => s.ekipId !== null)
      : [];
  const enCok = Math.max(1, ...satirlar.map((s) => s.katilan));
  // Halkalar dıştan içe; sığmayan ekip yalnız altta yazıyla kalır.
  const halkalar = satirlar.slice(0, HALKA_RENKLERI.length);
  return (
    <section
      aria-labelledby="ekip-kirilimi-karti"
      className={`${KUTU} flex flex-col gap-3`}
    >
      <h2 id="ekip-kirilimi-karti" className={BOLUM_BASLIGI}>
        Ekip kırılımı
      </h2>
      {kirilim.durum === "sprint_yok" || satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          {kirilim.durum === "sprint_yok"
            ? OZET_METINLERI.sprintYok
            : "Bu ay sprint etkinliğine katılım yok"}
        </p>
      ) : (
        <>
          <svg
            viewBox="0 0 400 240"
            className="block h-auto w-full overflow-visible"
            role="img"
            aria-label={satirlar.map((s) => `${s.ad} ${s.katilan}`).join(", ")}
          >
            {halkalar.map((s, i) => {
              const r = HALKA_DIS - i * HALKA_ARASI;
              const aci = (s.katilan / enCok) * HALKA_EN_GENIS;
              const uc = noktasi(r, aci);
              const etiketY = 40 + i * 48;
              const renk = HALKA_RENKLERI[i];
              return (
                <g key={s.ekipId ?? "yok"}>
                  <path
                    d={`M${MX + 6} ${MY - r} L${MX + 50 + i * 10} ${MY - r} L250 ${etiketY} L266 ${etiketY}`}
                    fill="none"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                    className={renk.cizgi}
                  />
                  <path
                    d={yay(r, aci)}
                    fill="none"
                    strokeWidth="12"
                    strokeLinecap="round"
                    className={renk.cizgi}
                  />
                  <circle
                    cx={uc.x}
                    cy={uc.y}
                    r="10"
                    fillOpacity={0.45}
                    className={renk.dolgu}
                  />
                  <text
                    x={uc.x}
                    y={uc.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="fill-foreground text-label font-semibold tabular-nums"
                  >
                    {s.katilan}
                  </text>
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
