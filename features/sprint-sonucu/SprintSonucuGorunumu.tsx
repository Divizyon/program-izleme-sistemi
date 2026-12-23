import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import { yuzde, type SquadIlerlemesi } from "@/lib/sprint-squad-ilerlemesi";

// Sprint sonucu V1 (tuval, Sıla Aktaş 19.12 13.15; tuvaldeki son hâli):
// dört gösterge, squad bazında iş sonucu tablosu, başarı oranı
// karşılaştırması (İyi / Takipte / Eşik altı) ve genel sonuç halkası.
// Tuvaldeki "Mentor" sütunu yok: squad'ın mentoru veride tutulmuyor.

const BOS = "Veri yok";
const yuzdeMetni = (y: number | null) => (y === null ? BOS : `%${y}`);

// Tuvaldeki squad paleti (01–04 sırasıyla).
const RENK = ["bg-squad-1", "bg-squad-2", "bg-squad-3", "bg-squad-4"] as const;
const renk = (i: number) => RENK[i % RENK.length];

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
  bos: {
    ad: BOS,
    ipucu: null,
    sinif: "bg-muted text-muted-foreground",
    ikon: null,
  },
  iyi: {
    ad: "İyi",
    ipucu: `≥ %${IYI_ESIGI}`,
    sinif: "bg-success/30 text-foreground",
    ikon: "M3 8.5l3.2 3.2L13 5",
  },
  takipte: {
    ad: "Takipte",
    ipucu: `%${KRITIK_ESIK}–${IYI_ESIGI - 1}`,
    sinif: "bg-warning/30 text-foreground",
    ikon: "M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM8 5v4M8 11h.01",
  },
  esik_alti: {
    ad: "Eşik altı",
    ipucu: `< %${KRITIK_ESIK}`,
    sinif: "bg-destructive/30 text-foreground",
    ikon: "M8 2l6.5 11.5h-13zM8 6.5v3M8 11.5h.01",
  },
} as const;

/**
 * ÖRNEK VERİ (PO, 23 Ara: showcase). Programda sonradan tamamlanan iş hiç
 * yokken, açık işi olan her squad'ın 1 açık işi sonradan tamamlanmış
 * gösterilir; ekranın her yeri (kartlar, tablolar, halka, nihai başarı) bu
 * sayılarla çizilir ve satır toplamları tutar. Ekranda örnek olduğu yazmaz.
 * Gerçek sonradan tamamlanan iş gelince kendiliğinden kalkar.
 */
export function ornekliSquadlar(
  squadlar: readonly SquadIlerlemesi[],
): readonly SquadIlerlemesi[] {
  if (squadlar.some((s) => s.sonradan > 0)) return squadlar;
  return squadlar.map((s) =>
    s.acik > 0
      ? {
          ...s,
          sonradan: s.sonradan + 1,
          acik: s.acik - 1,
          tamamlananToplam: s.tamamlananToplam + 1,
        }
      : s,
  );
}

// Değerler başlığın sağ ucundan biraz içeride (PO, 23 Ara).
const SAYI = "pr-8 font-heading text-heading-sm text-foreground tabular-nums";

export function SprintSonucuGorunumu({
  squadlar: okunan,
}: {
  squadlar: readonly SquadIlerlemesi[];
}) {
  const squadlar = ornekliSquadlar(okunan);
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
  // Sprint sonunda bitmeyen ve Sonradan tamamlanan kartlarının alt yazısı
  // PO isteğiyle kalktı (23 Ara).
  const gostergeler: { ad: string; deger: number; alt?: string }[] = [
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
    },
    {
      ad: "Sonradan tamamlanan",
      deger: sonradan,
    },
  ];
  const halkaToplami = toplam;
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
      cizilen: nihaiSayi - son,
      sinif: "stroke-squad-2",
      dolgu: "fill-squad-2",
      zemin: "bg-squad-2",
    },
    {
      ad: "Açık iş",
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
    // Çizgi halkanın dış kenarından (r = 80 + 12) başlar.
    const px = 200 + 93 * Math.sin(a);
    const py = 190 - 93 * Math.cos(a);
    if (i === 0)
      return {
        cizgi: `M${f(px)} ${f(py)} V324`,
        ok: `M${f(px)} 336 L${f(px - 4)} 324 L${f(px + 4)} 324 Z`,
        x: px,
        y: 354,
        hiza: "middle" as const,
      };
    // Yan etiketler: çizgi dilimden dik yukarı çıkar, 70 hizasında yatay
    // olarak etikete döner; etiket dirseğe göre kayar, çizgi yazıya binmez.
    // Dilim halkanın alt yarısındaysa çizgi önce yana, halkanın dışına çıkar.
    const ust = py <= 190;
    if (i === 1) {
      const dirsek = ust ? px : 96;
      const x = Math.min(116, dirsek - 34);
      return {
        cizgi: `M${f(px)} ${f(py)} ${ust ? "" : "H96 "}V70 H${f(x + 22)}`,
        ok: `M${f(x + 10)} 70 L${f(x + 22)} 66 L${f(x + 22)} 74 Z`,
        x,
        y: 67,
        hiza: "end" as const,
      };
    }
    const dirsek = ust ? px : 304;
    const x = Math.max(284, dirsek + 34);
    return {
      cizgi: `M${f(px)} ${f(py)} ${ust ? "" : "H304 "}V70 H${f(x - 22)}`,
      ok: `M${f(x - 10)} 70 L${f(x - 22)} 66 L${f(x - 22)} 74 Z`,
      x,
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
            className={`${KUTU} flex flex-col justify-center gap-0.5 px-4.5! py-2.5!`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <span className="sp-gosterge-ad truncate text-muted-foreground">
              {k.ad}
            </span>
            <span className="sp-gosterge-deger text-foreground tabular-nums">
              {k.deger}
              <span className="ml-1.5 font-sans text-body-sm font-medium text-muted-foreground">
                iş
              </span>
            </span>
            {k.alt && (
              <span className="truncate text-body-sm text-muted-foreground">
                {k.alt}
              </span>
            )}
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
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full min-w-xl table-fixed text-body-md">
                <caption className="sr-only">Squad bazında iş sonucu</caption>
                <thead>
                  <tr className="text-right text-label text-muted-foreground *:whitespace-nowrap">
                    <th
                      scope="col"
                      className="w-1/6 py-2 text-left font-medium"
                    >
                      <span className="sr-only">Squad</span>
                    </th>
                    <th scope="col" className="w-1/6 py-2 font-medium">
                      Tamamlanan iş
                    </th>
                    <th scope="col" className="w-2/7 py-2 font-medium">
                      Sonradan tamamlanan iş
                    </th>
                    <th scope="col" className="w-1/6 py-2 font-medium">
                      Açık kalan iş
                    </th>
                    <th scope="col" className="py-2 pr-8 font-medium">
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
                            className={`size-2 shrink-0 rounded-full ${renk(i)}`}
                          />
                          <b className="block min-w-0 truncate font-heading text-heading-sm font-bold text-foreground">
                            {s.ad}
                          </b>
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
            <h2 id="basari-karsilastirma" className={BOLUM_BASLIGI}>
              Başarı oranı karşılaştırması
            </h2>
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
                      Nihai başarı
                    </th>
                    <th scope="col" className="py-2 font-bold">
                      Durum
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {squadlar.map((s, i) => {
                    const p2 = yuzde(s.tamamlananToplam, s.toplam);
                    const d = DURUM[basamak(p2)];
                    return (
                      <tr
                        key={s.id}
                        style={{ animationDelay: `${i * 90 + 200}ms` }}
                        className="border-b border-border last:border-b-0 motion-safe:animate-belir"
                      >
                        <th scope="row" className="py-3 text-left font-normal">
                          <span className="flex min-w-0 items-center gap-2">
                            <i
                              aria-hidden="true"
                              className={`size-2 shrink-0 rounded-full ${renk(i)}`}
                            />
                            <b className="truncate font-heading text-heading-sm font-bold text-foreground">
                              {s.ad}
                            </b>
                          </span>
                        </th>
                        <td className="py-3">
                          <b className="sp-oran text-foreground tabular-nums">
                            {yuzdeMetni(p2)}
                          </b>
                        </td>
                        <td className="py-3">
                          <span className="group/esik relative inline-block">
                            <span
                              tabIndex={d.ipucu ? 0 : undefined}
                              aria-describedby={
                                d.ipucu ? `esik-${s.id}` : undefined
                              }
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
                            {d.ipucu && (
                              <span
                                id={`esik-${s.id}`}
                                role="tooltip"
                                className="invisible absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 rounded-md bg-secili px-2.5 py-1.5 text-body-sm font-semibold whitespace-nowrap text-secili-yazi tabular-nums opacity-0 shadow-md transition-[opacity,visibility] duration-200 ease-out group-focus-within/esik:visible group-focus-within/esik:opacity-100 group-hover/esik:visible group-hover/esik:opacity-100 motion-reduce:transition-none"
                              >
                                {d.ipucu}
                              </span>
                            )}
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
              viewBox="-70 44 540 338"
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
                  <dd className="ml-auto sp-sayi tabular-nums">{d.cizilen}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
    </>
  );
}
