import { ALT_BASLIK, BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import { yuzde, type SquadIlerlemesi } from "@/lib/sprint-squad-ilerlemesi";

// Sprint sonucu V1 (tuval, Sıla Aktaş 19.12 13.15; tuvaldeki son hâli):
// dört gösterge, squad bazında iş sonucu tablosu, başarı oranı
// karşılaştırması (İyi / Takipte / Eşik altı) ve genel sonuç halkası.
// Tuvaldeki "Mentor" sütunu yok: squad'ın mentoru veride tutulmuyor.

const BOS = "Veri yok";
const yuzdeMetni = (y: number | null) => (y === null ? BOS : `%${y}`);
const kod = (id: number) => String(id).padStart(2, "0");

// Tuvaldeki squad paleti (01–04 sırasıyla).
const RENK = ["bg-squad-1", "bg-squad-2", "bg-squad-3", "bg-squad-4"] as const;
const renk = (i: number) => RENK[i % RENK.length];
/** Göstergelerin sol çizgisi (tuval: toplam, sonunda, bitmeyen, sonradan). */
const GOSTERGE_RENGI = [3, 0, 2, 1] as const;

/** Tasarımdaki durum eşikleri: İyi ≥ %90 · Takipte %80–89 · Eşik altı < %80. */
export const IYI_ESIGI = 90;
export const KRITIK_ESIK = 80;
export function basamak(
  y: number | null,
): "bos" | "iyi" | "takipte" | "esik_alti" {
  if (y === null) return "bos";
  if (y >= IYI_ESIGI) return "iyi";
  if (y >= KRITIK_ESIK) return "takipte";
  return "esik_alti";
}
const DURUM = {
  bos: { ad: BOS, sinif: "bg-muted text-muted-foreground", ikon: null },
  iyi: {
    ad: "İyi",
    sinif: "bg-squad-1 text-siyah",
    ikon: "M3 8.5l3.2 3.2L13 5",
  },
  takipte: {
    ad: "Takipte",
    sinif: "bg-destructive text-page-acik",
    ikon: "M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM8 5v4M8 11h.01",
  },
  esik_alti: {
    ad: "Eşik altı",
    sinif: "bg-squad-3 text-squad-3-yazi",
    ikon: "M8 2l6.5 11.5h-13zM8 6.5v3M8 11.5h.01",
  },
} as const;

/**
 * Sonradan tamamlanan iş hiç yokken halkada çizilen örnek dilimin sayısı
 * (22 Aralık): dilim boş kalmasın diye, "örnek" yazısıyla. Gerçek sayı
 * gelince kendiliğinden kalkar; göstergeler, tablolar ve halkanın altındaki
 * liste her zaman gerçek sayıyı yazar.
 */
export function ornekSonradan(sonradan: number, toplam: number): number {
  return sonradan === 0 && toplam > 0 ? Math.max(1, Math.round(toplam / 8)) : 0;
}

const SAYI = "font-heading text-heading-sm text-foreground tabular-nums";

export function SprintSonucuGorunumu({
  squadlar,
}: {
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
  const ornek = ornekSonradan(nihaiSayi - son, toplam);
  // Dilimlerin payı örnekle birlikte hesaplanır; örnek yoksa toplam aynıdır.
  const halkaToplami = toplam + ornek;
  const dilimler = [
    {
      ad: "Sprint sonunda tamamlanan",
      n: son,
      cizilen: son,
      sinif: "stroke-squad-1",
      dolgu: "fill-squad-1",
      zemin: "bg-squad-1",
    },
    {
      ad: "Sonradan tamamlanan",
      n: nihaiSayi - son,
      cizilen: nihaiSayi - son + ornek,
      sinif: "stroke-squad-2",
      dolgu: "fill-squad-2",
      zemin: "bg-squad-2",
    },
    {
      ad: "Hâlâ açık",
      n: acik,
      cizilen: acik,
      sinif: "stroke-squad-3",
      dolgu: "fill-squad-3",
      zemin: "bg-squad-3",
    },
  ];
  let birikim = 0;
  // Tuvaldeki halka (SprintSonucu · Genel sonuç): ilk dilimin ortası alta
  // döner; her dilime kesik çizgili, oklu etiket (alt, sol üst, sağ üst).
  const ortalar: number[] = [];
  let aci = 0;
  for (const d of dilimler) {
    const genislik = toplam > 0 ? (d.cizilen / halkaToplami) * 360 : 0;
    ortalar.push(aci + genislik / 2);
    aci += genislik;
  }
  const donus = 180 - ortalar[0];
  const f = (n: number) => n.toFixed(1);
  const cagrilar = dilimler.map((d, i) => {
    const a = ((ortalar[i] + donus) * Math.PI) / 180;
    const px = 200 + 97 * Math.sin(a);
    const py = 190 - 97 * Math.cos(a);
    if (i === 0)
      return {
        cizgi: `M${f(px)} ${f(py)} V324`,
        ok: `M${f(px)} 336 L${f(px - 4)} 324 L${f(px + 4)} 324 Z`,
        x: px,
        y: 354,
        hiza: "middle" as const,
      };
    if (i === 1)
      return {
        cizgi: `M${f(px)} ${f(py)} L${f(px - 26)} 70 H138`,
        ok: "M126 70 L138 66 L138 74 Z",
        x: 116,
        y: 67,
        hiza: "end" as const,
      };
    return {
      cizgi: `M${f(px)} ${f(py)} L${f(px + 26)} 70 H262`,
      ok: "M274 70 L262 66 L262 74 Z",
      x: 284,
      y: 67,
      hiza: "start" as const,
    };
  });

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

      <div className="grid gap-3 2xl:grid-cols-[minmax(0,1fr)_440px]">
        <div className="flex min-w-0 flex-col gap-3">
          <section
            aria-labelledby="squad-sonucu"
            className={`${KUTU} flex flex-col gap-2`}
          >
            <h2 id="squad-sonucu" className={BOLUM_BASLIGI}>
              Squad bazında iş sonucu
            </h2>
            <p className="text-body-sm text-muted-foreground">
              Sprint sonunda tamamlanan, sonradan biten ve açık kalan iş
              sayıları.
            </p>
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full min-w-xl table-fixed text-body-md">
                <caption className="sr-only">Squad bazında iş sonucu</caption>
                <thead>
                  <tr className="text-right text-label text-muted-foreground">
                    <th
                      scope="col"
                      className="w-2/7 py-2 text-left font-medium"
                    >
                      <span className="sr-only">Squad</span>
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      Tamamlanan
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      Sonradan
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      Açık
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      Toplam
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {squadlar.map((s, i) => (
                    <tr
                      key={s.id}
                      style={{ animationDelay: `${i * 90 + 100}ms` }}
                      className="text-right motion-safe:animate-belir"
                    >
                      <th scope="row" className="py-3 text-left font-normal">
                        <span className="flex items-center gap-2">
                          <i
                            aria-hidden="true"
                            className={`h-8.5 w-1.5 shrink-0 ${renk(i)}`}
                          />
                          <span className="min-w-0">
                            <span className="sp-ust block text-muted-foreground">
                              SQUAD {kod(s.id)}
                            </span>
                            <b className="block truncate font-heading text-heading-sm font-bold text-foreground">
                              {s.ad}
                            </b>
                          </span>
                        </span>
                      </th>
                      <td className={SAYI}>{s.sprintSonu}</td>
                      <td className={SAYI}>{s.sonradan}</td>
                      <td className={SAYI}>{s.acik}</td>
                      <td className={`${SAYI} text-muted-foreground!`}>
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
            className={`${KUTU} flex flex-col gap-2`}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <h2 id="basari-karsilastirma" className={BOLUM_BASLIGI}>
                Başarı oranı karşılaştırması
              </h2>
              <span className="ml-auto text-body-sm text-muted-foreground">
                İyi ≥ %{IYI_ESIGI} · Takipte %{KRITIK_ESIK}–{IYI_ESIGI - 1} ·
                Eşik altı &lt; %{KRITIK_ESIK}
              </span>
            </div>
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full min-w-xl table-fixed text-body-md">
                <caption className="sr-only">
                  Squad bazında başarı oranı
                </caption>
                <thead>
                  <tr className="border-b border-border text-left text-label font-bold tracking-wider text-muted-foreground uppercase">
                    <th scope="col" className="py-2 font-bold">
                      Ekip
                    </th>
                    <th scope="col" className="py-2 font-bold">
                      Sprint sonu
                    </th>
                    <th scope="col" className="py-2 font-bold">
                      Sonradan
                    </th>
                    <th scope="col" className="py-2 font-bold">
                      Nihai
                    </th>
                    <th scope="col" className="py-2 font-bold">
                      Durum
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {squadlar.map((s, i) => {
                    const p1 = yuzde(s.sprintSonu, s.toplam);
                    const p2 = yuzde(s.tamamlananToplam, s.toplam);
                    const d = DURUM[basamak(p2)];
                    return (
                      <tr
                        key={s.id}
                        style={{ animationDelay: `${i * 90 + 200}ms` }}
                        className="border-b border-border last:border-b-0 motion-safe:animate-belir"
                      >
                        <th scope="row" className="py-3 text-left font-normal">
                          <b className="block font-heading text-heading-sm font-bold text-foreground">
                            Squad {kod(s.id)}
                          </b>
                          <span className="flex min-w-0 items-center gap-1.5 text-body-sm font-semibold text-muted-foreground">
                            <i
                              aria-hidden="true"
                              className={`size-2 shrink-0 rounded-full ${renk(i)}`}
                            />
                            <span className="truncate">{s.ad}</span>
                          </span>
                        </th>
                        <td className="py-3">
                          <span className="flex items-baseline gap-2">
                            <b className="sp-oran text-foreground tabular-nums">
                              {yuzdeMetni(p1)}
                            </b>
                            <span className="text-body-sm text-muted-foreground tabular-nums">
                              {s.sprintSonu} / {s.toplam}
                            </span>
                          </span>
                        </td>
                        <td className="py-3">
                          <span className="sp-sayac text-foreground tabular-nums">
                            {s.sonradan}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className="flex items-baseline gap-2">
                            <b className="sp-oran text-foreground tabular-nums">
                              {yuzdeMetni(p2)}
                            </b>
                            <span className="text-body-sm text-muted-foreground tabular-nums">
                              {s.tamamlananToplam} / {s.toplam}
                            </span>
                          </span>
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-flex h-6.5 items-center gap-1.5 rounded-md px-2.5 text-body-sm font-bold whitespace-nowrap ${d.sinif}`}
                          >
                            {d.ikon && (
                              <svg
                                aria-hidden="true"
                                width="14"
                                height="14"
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d={d.ikon} />
                              </svg>
                            )}
                            {d.ad}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <section
          aria-labelledby="genel-sonuc"
          className={`${KUTU} flex flex-col gap-3`}
        >
          <h2 id="genel-sonuc" className={BOLUM_BASLIGI}>
            Genel sonuç
          </h2>
          <div className="flex flex-1 flex-col items-center justify-evenly gap-6">
            <svg
              viewBox="-30 44 430 338"
              className="max-h-108 w-full"
              role="img"
              aria-label={`Toplam ${toplam} işin ${son} tanesi sprint sonunda, ${nihaiSayi - son} tanesi sonradan tamamlandı, ${acik} tanesi açık`}
            >
              <circle
                cx="200"
                cy="190"
                r="80"
                fill="none"
                strokeWidth="24"
                className="stroke-muted"
              />
              {toplam > 0 &&
                dilimler.map((d, i) => {
                  const uz = (d.cizilen / halkaToplami) * 100;
                  const ofset = -birikim;
                  birikim += uz;
                  return (
                    <circle
                      key={d.ad}
                      cx="200"
                      cy="190"
                      r="80"
                      fill="none"
                      strokeWidth="24"
                      pathLength={100}
                      strokeDasharray={`${uz} 100`}
                      strokeDashoffset={ofset}
                      transform={`rotate(${f(donus - 90)} 200 190)`}
                      style={{ animationDelay: `${i * 130 + 150}ms` }}
                      className={`${d.sinif} motion-safe:animate-halka-ciz`}
                    />
                  );
                })}
              <text
                x="200"
                y="198"
                textAnchor="middle"
                fontSize="34"
                className="fill-foreground font-heading font-extrabold tabular-nums"
              >
                {yuzdeMetni(nihai)}
              </text>
              <text
                x="200"
                y="218"
                textAnchor="middle"
                fontSize="11"
                className="fill-muted-foreground font-semibold"
              >
                nihai başarı
              </text>
              {toplam > 0 &&
                cagrilar.map((c, i) => (
                  <g
                    key={dilimler[i].ad}
                    aria-hidden="true"
                    style={{ animationDelay: `${(i + 2) * 70 + 150}ms` }}
                    className="motion-safe:animate-belir"
                  >
                    <path
                      d={c.cizgi}
                      fill="none"
                      strokeWidth="1.4"
                      strokeDasharray="4 3"
                      className={dilimler[i].sinif}
                    />
                    <path d={c.ok} className={dilimler[i].dolgu} />
                    <text
                      x={f(c.x)}
                      y={c.y}
                      textAnchor={c.hiza}
                      fontSize="12.5"
                      className="fill-muted-foreground font-semibold"
                    >
                      {dilimler[i].ad}
                    </text>
                    <text
                      x={f(c.x)}
                      y={c.y + 19}
                      textAnchor={c.hiza}
                      fontSize="17"
                      className="fill-foreground font-heading font-extrabold tabular-nums"
                    >
                      {dilimler[i].cizilen}
                      {i === 1 && ornek > 0 && " (örnek)"}
                    </text>
                  </g>
                ))}
            </svg>
            <dl className="flex w-full flex-col gap-5 text-body-md text-foreground">
              {dilimler.map((d) => (
                <div key={d.ad} className="flex items-center gap-2">
                  <i
                    aria-hidden="true"
                    className={`size-2.5 shrink-0 ${d.zemin}`}
                  />
                  <dt>{d.ad}</dt>
                  <dd className="ml-auto sp-sayi tabular-nums">{d.n}</dd>
                </div>
              ))}
              <div className="flex items-center gap-2 border-t border-border pt-2">
                <i aria-hidden="true" className="size-2.5 shrink-0 bg-border" />
                <dt className={ALT_BASLIK}>Sprint sonu başarı</dt>
                <dd className="ml-auto sp-sayi tabular-nums">
                  {yuzdeMetni(sonOran)}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </div>
    </>
  );
}
