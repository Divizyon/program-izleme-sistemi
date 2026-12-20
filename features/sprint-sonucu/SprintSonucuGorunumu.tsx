import { ALT_BASLIK, BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import {
  yuzde,
  type SprintHaftasi,
  type SquadIlerlemesi,
} from "@/lib/sprint-squad-ilerlemesi";

// Sprint sonucu V1 (tuval, Sıla Aktaş 19.12 13.15): dört gösterge, squad
// bazında halka grafiği (dıştan içe haftalar → sonradan dahil nihai oran),
// başarı karşılaştırması, sıralama ve genel sonuç.

const BOS = "Veri yok";
const yuzdeMetni = (y: number | null) => (y === null ? BOS : `%${y}`);
const kod = (id: number) => String(id).padStart(2, "0");

// Tuvaldeki squad paleti (01–04 sırasıyla).
const RENK = ["bg-squad-1", "bg-squad-2", "bg-squad-3", "bg-squad-4"] as const;
const KENAR = [
  "border-l-squad-1",
  "border-l-squad-2",
  "border-l-squad-3",
  "border-l-squad-4",
] as const;
const renk = (i: number) => RENK[i % RENK.length];
const kenar = (i: number) => KENAR[i % KENAR.length];
/** Göstergelerin sol çizgisi (tuval: toplam, sonunda, bitmeyen, sonradan). */
const GOSTERGE_RENGI = [3, 0, 2, 1] as const;

/** Tasarımdaki kritik eşik ve renk basamakları. */
export const KRITIK_ESIK = 80;
export function basamak(
  y: number | null,
): "bos" | "cok_iyi" | "iyi" | "orta" | "esik_alti" {
  if (y === null) return "bos";
  if (y >= 95) return "cok_iyi";
  if (y >= 90) return "iyi";
  if (y >= KRITIK_ESIK) return "orta";
  return "esik_alti";
}
const DOLGU = {
  bos: "fill-muted",
  cok_iyi: "fill-squad-1",
  iyi: "fill-squad-2",
  orta: "fill-squad-3",
  esik_alti: "fill-card",
} as const;
const LEJANT = [
  ["cok_iyi", "≥%95", "bg-squad-1"],
  ["iyi", "%90–94", "bg-squad-2"],
  ["orta", "%80–89", "bg-squad-3"],
  [
    "esik_alti",
    "<%80 eşik altı",
    "geride-tarama border border-squad-4 bg-squad-4/60",
  ],
] as const;

function Halka({
  haftalar,
  squadlar,
  nihai,
}: {
  haftalar: readonly SprintHaftasi[];
  squadlar: readonly SquadIlerlemesi[];
  nihai: number | null;
}) {
  const CX = 200;
  const R0 = 62;
  const halkaSayisi = haftalar.length + 1;
  const RT = 100 / halkaSayisi;
  const ARA = 3;
  const dilim = (360 - squadlar.length * ARA) / Math.max(1, squadlar.length);
  const nokta = (r: number, a: number) => {
    const q = ((a - 90) * Math.PI) / 180;
    return [CX + r * Math.cos(q), CX + r * Math.sin(q)];
  };
  const yay = (r1: number, r2: number, a1: number, a2: number) => {
    const f = (n: number) => n.toFixed(2);
    const [x1, y1] = nokta(r2, a1);
    const [x2, y2] = nokta(r2, a2);
    const [x3, y3] = nokta(r1, a2);
    const [x4, y4] = nokta(r1, a1);
    const buyuk = a2 - a1 > 180 ? 1 : 0;
    return `M${f(x1)} ${f(y1)} A${r2} ${r2} 0 ${buyuk} 1 ${f(x2)} ${f(y2)} L${f(x3)} ${f(y3)} A${r1} ${r1} 0 ${buyuk} 0 ${f(x4)} ${f(y4)} Z`;
  };
  const etiketler = [...haftalar.map((_, g) => `HF${g + 1}`), "SON"];
  return (
    <svg
      viewBox="-130 -10 660 420"
      className="mx-auto w-full max-w-xl"
      role="img"
      aria-label="Squadların haftalık plana göre tamamlanma oranları"
    >
      <defs>
        <pattern
          id="esik-alti"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="6" height="6" className="fill-card" />
          <rect width="2" height="6" className="fill-muted-foreground" />
        </pattern>
      </defs>
      {squadlar.map((s, k) => {
        const a1 = 7 + k * (dilim + ARA);
        const a2 = a1 + dilim;
        const degerler: [number | null, string, string][] = [
          ...haftalar.map((h, g): [number | null, string, string] => [
            yuzde(s.tamamlanan[g], s.plan[g]),
            `${s.tamamlanan[g]} / ${s.plan[g]}`,
            h.ad,
          ]),
          [
            yuzde(s.tamamlananToplam, s.toplam),
            `${s.tamamlananToplam} / ${s.toplam}`,
            "Sonradan dahil",
          ],
        ];
        const [lx, ly] = nokta(R0 + halkaSayisi * RT + 16, (a1 + a2) / 2);
        return (
          <g key={s.id}>
            {degerler.map(([y, metin, ad], h) => {
              const dis = R0 + (halkaSayisi - h) * RT;
              const ic = dis - RT + 1.5;
              const b = basamak(y);
              const [tx, ty] = nokta((dis + ic) / 2, (a1 + a2) / 2);
              return (
                <g key={ad}>
                  <title>{`${s.ad} · ${ad}: ${y === null ? BOS : `plana göre %${y}`} (${metin})`}</title>
                  <path
                    d={yay(ic, dis, a1 + 0.5, a2 - 0.5)}
                    className={
                      b === "esik_alti" ? "stroke-muted-foreground" : DOLGU[b]
                    }
                    fill={b === "esik_alti" ? "url(#esik-alti)" : undefined}
                    strokeWidth={b === "esik_alti" ? 1 : 0}
                  />
                  <text
                    x={tx}
                    y={ty + 3.3}
                    textAnchor="middle"
                    className={`text-label tabular-nums ${b === "cok_iyi" || b === "esik_alti" || b === "bos" ? "fill-foreground" : "fill-primary-foreground"}`}
                  >
                    {y === null ? "—" : y}
                  </text>
                </g>
              );
            })}
            <text
              x={lx}
              y={ly + 4}
              textAnchor={lx >= CX ? "start" : "end"}
              className="fill-foreground font-heading text-body-sm"
            >
              {s.ad}
            </text>
          </g>
        );
      })}
      {etiketler.map((t, h) => (
        <text
          key={t}
          x={CX}
          y={CX - (R0 + (halkaSayisi - h) * RT - RT / 2) + 2.5}
          textAnchor="middle"
          className="fill-muted-foreground text-label"
        >
          {t}
        </text>
      ))}
      <text
        x={CX}
        y={CX + 4}
        textAnchor="middle"
        className="fill-foreground font-heading text-heading-md tabular-nums"
      >
        {yuzdeMetni(nihai)}
      </text>
      <text
        x={CX}
        y={CX + 20}
        textAnchor="middle"
        className="fill-muted-foreground text-label"
      >
        NİHAİ BAŞARI
      </text>
    </svg>
  );
}

export function SprintSonucuGorunumu({
  haftalar,
  squadlar,
}: {
  haftalar: readonly SprintHaftasi[];
  squadlar: readonly SquadIlerlemesi[];
}) {
  const T = (f: (s: SquadIlerlemesi) => number) =>
    squadlar.reduce((a, s) => a + f(s), 0);
  const toplam = T((s) => s.toplam);
  const son = T((s) => s.sprintSonu);
  const sonradan = T((s) => s.sonradan);
  const acik = T((s) => s.acik);
  // Zamanı bilinmeyen tamamlanmış kartlar nihaiye girer, sprint sonuna girmez.
  const nihaiSayi = T((s) => s.tamamlananToplam);
  const nihai = yuzde(nihaiSayi, toplam);
  const sonOran = yuzde(son, toplam);
  const gostergeler = [
    {
      ad: "Toplam iş",
      deger: toplam,
      alt: `${squadlar.length} squad · sprint sonucu`,
    },
    {
      ad: "Sprint sonunda tamamlanan",
      deger: son,
      alt: `${yuzdeMetni(sonOran)} başarı`,
    },
    {
      ad: "Sprint sonunda bitmeyen",
      deger: toplam - son,
      alt: `Bu işlerden ${sonradan} tanesi sonradan bitti`,
    },
    {
      ad: "Sonradan tamamlanan",
      deger: sonradan,
      alt: `Hâlâ açık ${acik} iş · nihai ${yuzdeMetni(nihai)}`,
    },
  ];
  const sirali = [...squadlar].sort(
    (a, b) =>
      (yuzde(b.tamamlananToplam, b.toplam) ?? -1) -
      (yuzde(a.tamamlananToplam, a.toplam) ?? -1),
  );
  const dilimler = [
    {
      ad: "Sprint sonunda tamamlanan",
      n: son,
      sinif: "stroke-squad-1",
      zemin: "bg-squad-1",
    },
    {
      ad: "Sonradan tamamlanan",
      n: nihaiSayi - son,
      sinif: "stroke-squad-2",
      zemin: "bg-squad-2",
    },
    { ad: "Hâlâ açık", n: acik, sinif: "stroke-squad-3", zemin: "bg-squad-3" },
  ];
  let birikim = 0;

  return (
    <>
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
              className={`absolute inset-y-0 left-0 block w-1.5 ${renk(GOSTERGE_RENGI[i])}`}
            />
            <span className="sp-gosterge-ad truncate text-muted-foreground">
              {k.ad}
            </span>
            <span className="sp-gosterge-deger text-foreground tabular-nums">
              {k.deger}
              <span className="ml-1.5 font-sans text-body-sm font-medium text-muted-foreground">
                iş
              </span>
            </span>
            <span className="truncate text-body-sm text-muted-foreground">
              {k.alt}
            </span>
          </section>
        ))}
      </div>

      <div className="grid gap-3 2xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section
            aria-labelledby="squad-sonucu"
            className={`${KUTU} flex flex-col gap-3`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="squad-sonucu" className={BOLUM_BASLIGI}>
                Squad bazında iş sonucu
              </h2>
              <span className="ml-auto border border-border px-2.5 py-1 font-heading text-label font-semibold text-foreground">
                Kritik eşik · %{KRITIK_ESIK}
              </span>
            </div>
            <p className="text-body-sm text-muted-foreground">
              Halkalar dıştan içe: sprint haftaları, en içte sonradan
              tamamlananlar dahil nihai oran. Hücrelerde plana göre tamamlanma
              %.
            </p>
            <div className="grid items-center gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
              <div className="flex flex-col gap-2">
                <Halka haftalar={haftalar} squadlar={squadlar} nihai={nihai} />
                <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-body-sm text-muted-foreground">
                  {LEJANT.map(([k, ad, sinif]) => (
                    <li key={k} className="flex items-center gap-1.5">
                      <i aria-hidden="true" className={`size-2.5 ${sinif}`} />
                      {ad}
                    </li>
                  ))}
                </ul>
              </div>
              <table className="w-full table-fixed text-body-md">
                <caption className="sr-only">Squad bazında iş sonucu</caption>
                <thead>
                  <tr className="text-right text-body-sm text-muted-foreground">
                    <th scope="col" className="py-2 text-left font-medium">
                      <span className="sr-only">Squad</span>
                    </th>
                    <th
                      scope="col"
                      className="w-20 py-2 text-label font-medium"
                    >
                      Tamamlanan
                    </th>
                    <th
                      scope="col"
                      className="w-18 py-2 text-label font-medium"
                    >
                      Sonradan
                    </th>
                    <th
                      scope="col"
                      className="w-14 py-2 text-label font-medium"
                    >
                      Açık
                    </th>
                    <th
                      scope="col"
                      className="w-16 py-2 text-label font-medium"
                    >
                      Toplam
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {squadlar.map((s, i) => (
                    <tr
                      key={s.id}
                      className="border-t border-border text-right tabular-nums"
                    >
                      <th scope="row" className="py-2.5 text-left font-normal">
                        <span className="flex items-center gap-2">
                          <i
                            aria-hidden="true"
                            className={`h-8.5 w-1.5 shrink-0 ${renk(i)}`}
                          />
                          <span>
                            <span className="sp-ust block text-muted-foreground">
                              SQUAD {kod(s.id)}
                            </span>
                            <b className="font-heading text-heading-sm font-bold text-foreground">
                              {s.ad}
                            </b>
                          </span>
                        </span>
                      </th>
                      <td className="font-heading text-heading-sm">
                        {s.sprintSonu}
                      </td>
                      <td className="font-heading text-heading-sm">
                        {s.sonradan}
                      </td>
                      <td className="font-heading text-heading-sm">{s.acik}</td>
                      <td className="font-heading text-heading-sm">
                        {s.toplam}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section
            aria-labelledby="basari-karsilastirma"
            className={`${KUTU} flex flex-col gap-3`}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <h2 id="basari-karsilastirma" className={BOLUM_BASLIGI}>
                Başarı oranı karşılaştırması
              </h2>
              <span className="ml-auto flex items-center gap-1.5 text-body-sm text-muted-foreground">
                <i aria-hidden="true" className="size-2.5 bg-border" />
                Sprint sonu
              </span>
              <span className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
                <i
                  aria-hidden="true"
                  className="size-2.5 bg-muted-foreground"
                />
                Sonradan tamamlananlarla
              </span>
            </div>
            <div className="flex h-56 items-end gap-5">
              {squadlar.map((s, i) => {
                const p1 = yuzde(s.sprintSonu, s.toplam);
                const p2 = yuzde(s.tamamlananToplam, s.toplam);
                return (
                  <div
                    key={s.id}
                    className="flex h-full min-w-0 flex-1 flex-col items-center gap-1.5"
                  >
                    <div className="flex w-full flex-1 items-end justify-center gap-1">
                      {[
                        [p1, "bg-border", "Sprint sonu"],
                        [p2, renk(i), "Sonradan tamamlananlarla"],
                      ].map(([p, sinif, ad]) => (
                        <div
                          key={ad as string}
                          className="flex h-full w-1/3 flex-col items-center justify-end gap-1"
                        >
                          <span className="font-heading text-label font-semibold text-foreground tabular-nums">
                            {yuzdeMetni(p as number | null)}
                          </span>
                          <i
                            title={`${s.ad} · ${ad}: ${yuzdeMetni(p as number | null)}`}
                            className={`block w-full max-w-11 origin-bottom motion-safe:animate-sutun-yuksel ${sinif}`}
                            style={{
                              height: `${(p as number | null) ?? 0}%`,
                              animationDelay: `${i * 90 + 300}ms`,
                            }}
                          />
                        </div>
                      ))}
                    </div>
                    <span
                      className="w-full truncate text-center text-label font-semibold text-foreground"
                      title={s.ad}
                    >
                      {s.ad}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-5">
          <section
            aria-labelledby="basari-siralamasi"
            className={`${KUTU} flex flex-col gap-3`}
          >
            <h2 id="basari-siralamasi" className={BOLUM_BASLIGI}>
              Başarı sıralaması
            </h2>
            <p className="text-body-sm text-muted-foreground">
              Sonradan tamamlananlar dahil nihai oran
            </p>
            <ol className="flex flex-col gap-3">
              {sirali.map((s, k) => {
                const p2 = yuzde(s.tamamlananToplam, s.toplam);
                const p1 = yuzde(s.sprintSonu, s.toplam);
                const i = squadlar.indexOf(s);
                return (
                  <li
                    key={s.id}
                    className={`flex flex-col gap-1.5 border border-l-4 border-border bg-muted px-3 py-2 ${kenar(i)}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-6 shrink-0 items-center justify-center bg-foreground font-heading text-label font-extrabold text-background">
                        {k + 1}
                      </span>
                      <b className="min-w-0 flex-1 truncate font-heading text-heading-sm font-bold text-foreground">
                        {s.ad}
                      </b>
                      <b className="sp-oran shrink-0 text-right tabular-nums">
                        {yuzdeMetni(p2)}
                      </b>
                    </div>
                    <div className="relative h-2.5 bg-card" aria-hidden="true">
                      <i
                        className={`absolute inset-y-0 left-0 block origin-left motion-safe:animate-cubuk-dol ${renk(i)}`}
                        style={{ width: `${p2 ?? 0}%` }}
                      />
                      <i
                        title="Sprint sonu"
                        className="absolute -inset-y-1 block w-0.5 bg-foreground"
                        style={{ left: `${p1 ?? 0}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <section
            aria-labelledby="genel-sonuc"
            className={`${KUTU} flex flex-col gap-3`}
          >
            <h2 id="genel-sonuc" className={BOLUM_BASLIGI}>
              Genel sonuç
            </h2>
            <div className="flex flex-wrap items-center gap-5">
              <svg
                viewBox="0 0 100 100"
                className="size-36 shrink-0"
                role="img"
                aria-label={`Toplam ${toplam} işin ${son} tanesi sprint sonunda, ${nihaiSayi - son} tanesi sonradan tamamlandı, ${acik} tanesi açık`}
              >
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  strokeWidth="12"
                  className="stroke-muted"
                />
                {toplam > 0 &&
                  dilimler.map((d) => {
                    const uz = (d.n / toplam) * 100;
                    const ofset = -birikim;
                    birikim += uz;
                    return (
                      <circle
                        key={d.ad}
                        cx="50"
                        cy="50"
                        r="40"
                        fill="none"
                        strokeWidth="12"
                        pathLength={100}
                        strokeDasharray={`${uz} 100`}
                        strokeDashoffset={ofset}
                        transform="rotate(-90 50 50)"
                        className={d.sinif}
                      />
                    );
                  })}
                <text
                  x="50"
                  y="52"
                  textAnchor="middle"
                  className="fill-foreground font-heading text-heading-sm tabular-nums"
                >
                  {yuzdeMetni(nihai)}
                </text>
                <text
                  x="50"
                  y="64"
                  textAnchor="middle"
                  fontSize={8}
                  className="fill-muted-foreground"
                >
                  nihai başarı
                </text>
              </svg>
              <dl className="flex min-w-0 flex-1 flex-col gap-1.5 text-body-md text-foreground">
                {dilimler.map((d) => (
                  <div key={d.ad} className="flex items-center gap-2">
                    <i
                      aria-hidden="true"
                      className={`size-2.5 shrink-0 ${d.zemin}`}
                    />
                    <dt>{d.ad}</dt>
                    <dd className="ml-auto font-heading text-heading-sm tabular-nums">
                      {d.n}
                    </dd>
                  </div>
                ))}
                <div className="flex items-center gap-2 border-t border-border pt-1.5">
                  <dt className={ALT_BASLIK}>Sprint sonu başarı</dt>
                  <dd className="ml-auto font-heading text-heading-sm tabular-nums">
                    {yuzdeMetni(sonOran)}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
