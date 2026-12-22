import Link from "next/link";

import { KUTU } from "@/components/gorunum";
import { karsilastirmaOrani } from "@/lib/durum";
import { EKRANLAR } from "@/lib/yetki";

import { HAFTA_SAYISI, yuzdeMetni, type Pano, type PanoEkibi } from "./pano";

// Sprint › Ekip özeti V1 (tuval "AysegulEkipOzetiSprint", 20.12): sekme
// şeridi, dört halka kart, ekiplerin haftalık devam grafiği ve katılım
// tablosu. Ölçüler ve animasyon tasarımdan (globals.css · .eo-*), renkler
// token'lardan. Yalnız ekip ve toplu sayılar; kişi verisi yok.

/** Üretim kartı; Marketplace okunamadıysa null. */
export interface UretimOzeti {
  gerceklesen: number;
  hedef: number | null;
  hedefMetni: string;
  yuzde: number | null;
  /** Önceki ay sonundan bu yana; ay sonu kaydı yoksa null. */
  oncekiAyFarki: number | null;
}

const RENK = {
  marka: { cizgi: "stroke-brand", zemin: "bg-brand" },
  krem: { cizgi: "eo-krem-cizgi", zemin: "eo-krem-zemin" },
  gri: { cizgi: "stroke-muted-foreground", zemin: "bg-muted-foreground" },
  soluk: {
    cizgi: "stroke-muted-foreground/30",
    zemin: "bg-muted-foreground/30",
  },
  iyi: { cizgi: "stroke-success", zemin: "bg-success" },
  uyari: { cizgi: "stroke-warning", zemin: "bg-warning" },
  kotu: { cizgi: "stroke-destructive", zemin: "bg-destructive" },
} as const;

const KAYNAK = {
  "Dijital Günlük": { nokta: "bg-chart-4", kenar: "border-chart-4/40" },
  Marketplace: { nokta: "bg-chart-5", kenar: "border-chart-5/40" },
  "Program İzleme": {
    nokta: "bg-muted-foreground",
    kenar: "border-muted-foreground/40",
  },
} as const;

const YON = {
  artis: {
    ikon: "▲",
    isaret: "+",
    yazi: "text-sonuc-olumlu",
    rozet: "bg-success-subtle text-sonuc-olumlu",
    cizgi: "stroke-success",
    dolgu: "fill-success",
  },
  dusus: {
    ikon: "▼",
    isaret: "−",
    yazi: "text-sonuc-olumsuz",
    rozet: "bg-destructive-subtle text-sonuc-olumsuz",
    cizgi: "stroke-destructive",
    dolgu: "fill-destructive",
  },
  ayni: {
    ikon: "■",
    isaret: "",
    yazi: "text-muted-foreground",
    rozet: "bg-muted text-muted-foreground",
    cizgi: "stroke-muted-foreground",
    dolgu: "fill-muted-foreground",
  },
} as const;
const yonu = (fark: number | null) =>
  YON[!fark ? "ayni" : fark > 0 ? "artis" : "dusus"];
const farkMetni = (fark: number) => `${yonu(fark).isaret}${Math.abs(fark)}`;

interface Dilim {
  ad: string;
  renk: keyof typeof RENK;
  sayi: number;
  metin: string;
}

export function EkipPanosu({
  pano,
  uretim,
  esik,
}: {
  pano: Pano;
  uretim: UretimOzeti | null;
  esik: number;
}) {
  return (
    <div className="flex flex-col gap-4.5">
      <div className="eo-sekmeler w-max border border-border bg-muted">
        <span className="eo-sekme bg-brand font-bold text-siyah">Ekipler</span>
      </div>
      <p className="-mt-1.5 text-body-sm text-muted-foreground">
        Etkinlik katılımı · Katıldı ve Online &quot;geldi&quot;, Katılmadı ve
        Mazeretli &quot;gelmedi&quot; sayılır · kişi programa katıldığı tarihten
        itibaren sayılır
      </p>
      <Kartlar pano={pano} uretim={uretim} esik={esik} />
      <HaftalikDevam pano={pano} esik={esik} />
      <KatilimTablosu ekipler={pano.ekipler} />
    </div>
  );
}

function Kartlar({
  pano,
  uretim,
  esik,
}: {
  pano: Pano;
  uretim: UretimOzeti | null;
  esik: number;
}) {
  const { dagilim: d, durumlar, aktivasyon: a } = pano;
  const kayit = d.katildi + d.online + d.mazeretli + d.katilmadi;
  const pay = (ad: string, renk: Dilim["renk"], sayi: number): Dilim => ({
    ad,
    renk,
    sayi,
    metin: kayit === 0 ? "—" : `%${Math.round((sayi / kayit) * 100)}`,
  });
  const kisi = (ad: string, renk: Dilim["renk"], sayi: number): Dilim => ({
    ad,
    renk,
    sayi,
    metin: `${sayi} kişi`,
  });
  return (
    <section
      aria-label="Ekiplerin özeti"
      className="grid gap-4 rounded-md border border-brand/30 bg-card p-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <HalkaKart
        sira={0}
        ad="Ortalama devam"
        kaynak="Dijital Günlük"
        deger={yuzdeMetni(pano.oran)}
        alt="geldi"
        dilimler={[
          pay("Katıldı", "marka", d.katildi),
          pay("Online", "krem", d.online),
          pay("Mazeretli", "gri", d.mazeretli),
          pay("Katılmadı", "kotu", d.katilmadi),
        ]}
        dip={
          pano.fark === null
            ? "Önceki sprint verisi yok"
            : `${yonu(pano.fark).ikon} ${farkMetni(pano.fark)} puan son sprintte`
        }
        dipSinifi={yonu(pano.fark).yazi}
      />
      <HalkaKart
        sira={1}
        ad="Üretim · yayındaki ürün"
        kaynak="Marketplace"
        deger={uretim ? String(uretim.gerceklesen) : "—"}
        alt={
          uretim === null
            ? "veri yok"
            : uretim.hedef === null
              ? "ürün"
              : `/ ${uretim.hedef} hedef`
        }
        dilimler={
          uretim
            ? [
                {
                  ad: "Yayında",
                  renk: "iyi",
                  sayi: uretim.gerceklesen,
                  metin: `${uretim.gerceklesen} ürün`,
                },
                ...(uretim.hedef === null
                  ? []
                  : [
                      {
                        ad: "Hedefe kalan",
                        renk: "soluk" as const,
                        sayi: Math.max(0, uretim.hedef - uretim.gerceklesen),
                        metin: `${Math.max(0, uretim.hedef - uretim.gerceklesen)} ürün`,
                      },
                    ]),
              ]
            : []
        }
        dip={
          uretim
            ? [
                uretim.oncekiAyFarki === null
                  ? null
                  : `${yonu(uretim.oncekiAyFarki).ikon} ${farkMetni(uretim.oncekiAyFarki)} önceki aya göre`,
                uretim.yuzde === null
                  ? uretim.hedefMetni
                  : `%${uretim.yuzde} gerçekleşme`,
              ]
                .filter(Boolean)
                .join(" · ")
            : "Marketplace verisi alınamadı"
        }
        dipSinifi={
          uretim?.oncekiAyFarki == null
            ? YON.ayni.yazi
            : yonu(uretim.oncekiAyFarki).yazi
        }
      />
      <HalkaKart
        sira={2}
        ad="Kritik devamsızlık"
        kaynak="Dijital Günlük"
        kenar="border-destructive/40"
        deger={String(durumlar.kritik)}
        alt="kişi kritik"
        dilimler={[
          kisi("Normal", "iyi", durumlar.normal),
          kisi("Sınırda", "uyari", durumlar.sinirda),
          kisi("Kritik", "kotu", durumlar.kritik),
        ]}
        dip={`${pano.kisi} kişiden · eşik %${esik}`}
        dipSinifi={YON.ayni.yazi}
      />
      <HalkaKart
        sira={3}
        ad="Sprint aktivasyonu"
        kaynak="Program İzleme"
        deger={
          a && pano.kisi > 0
            ? `%${Math.round((a.aktif / pano.kisi) * 100)}`
            : "—"
        }
        alt={a ? "aktif" : "veri yok"}
        dilimler={
          a
            ? [
                kisi("Aktif", "iyi", a.aktif),
                kisi("Düşük aktif", "uyari", a.dusuk),
                kisi("Pasif", "kotu", a.pasif),
              ]
            : []
        }
        dip={
          a?.fark == null
            ? "Önceki sprint verisi yok"
            : `${yonu(a.fark).ikon} ${farkMetni(a.fark)} aktif kişi önceki sprinte göre`
        }
        dipSinifi={yonu(a?.fark ?? null).yazi}
      />
    </section>
  );
}

function HalkaKart({
  sira,
  ad,
  kaynak,
  deger,
  alt,
  dilimler,
  dip,
  dipSinifi,
  kenar = "border-border",
}: {
  sira: number;
  ad: string;
  kaynak: keyof typeof KAYNAK;
  deger: string;
  alt: string;
  dilimler: readonly Dilim[];
  dip: string;
  dipSinifi: string;
  kenar?: string;
}) {
  const toplam = dilimler.reduce((t, d) => t + d.sayi, 0);
  const uzunluklar = dilimler.map((d) =>
    toplam === 0 ? 0 : (d.sayi / toplam) * 100,
  );
  return (
    <article
      className={`eo-giris flex min-w-0 flex-col gap-4 rounded-md border bg-card px-6 py-5.5 ${kenar}`}
      style={{ animationDelay: `${sira * 150}ms` }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="eo-kart-ad text-muted-foreground">{ad}</h2>
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 font-mono text-label whitespace-nowrap text-muted-foreground ${KAYNAK[kaynak].kenar}`}
        >
          <i
            aria-hidden="true"
            className={`block size-1.5 rounded-full ${KAYNAK[kaynak].nokta}`}
          />
          {kaynak}
        </span>
      </div>
      <div className="flex flex-col items-center gap-4">
        <svg
          viewBox="0 0 112 112"
          className="size-42 shrink-0"
          role="img"
          aria-label={`${ad}: ${deger} ${alt}`}
        >
          <circle
            cx="56"
            cy="56"
            r="42"
            fill="none"
            strokeWidth="16"
            className="stroke-muted"
          />
          {dilimler.map((d, i) =>
            d.sayi === 0 ? null : (
              <circle
                key={d.ad}
                cx="56"
                cy="56"
                r="42"
                fill="none"
                strokeWidth="16"
                pathLength={100}
                transform="rotate(-90 56 56)"
                strokeDasharray={`${uzunluklar[i].toFixed(2)} 100`}
                strokeDashoffset={
                  -uzunluklar.slice(0, i).reduce((t, u) => t + u, 0)
                }
                className={`eo-dilim ${RENK[d.renk].cizgi}`}
                style={{ animationDelay: `${200 + i * 250}ms` }}
              >
                <title>{`${d.ad}: ${d.metin}`}</title>
              </circle>
            ),
          )}
          <text
            x="56"
            y="58"
            textAnchor="middle"
            fontSize="21"
            className="fill-foreground font-mono"
          >
            {deger}
          </text>
          <text
            x="56"
            y="74"
            textAnchor="middle"
            fontSize="10"
            className="fill-muted-foreground"
          >
            {alt}
          </text>
        </svg>
        <ul className="flex w-full min-w-0 flex-col gap-1.75">
          {dilimler.map((d) => (
            <li
              key={d.ad}
              className="flex items-center gap-2.25 text-body-md text-muted-foreground"
            >
              <i
                aria-hidden="true"
                className={`eo-kare block size-2.75 shrink-0 ${RENK[d.renk].zemin}`}
              />
              <span className="min-w-0 flex-1 truncate">{d.ad}</span>
              <span className="font-mono text-foreground">{d.metin}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className={`mt-auto text-body-md font-semibold ${dipSinifi}`}>{dip}</p>
    </article>
  );
}

const SATIR = "grid items-center gap-6 eo-satir";
const haftaX = (i: number) => 40 + i * 140;

function HaftalikDevam({ pano, esik }: { pano: Pano; esik: number }) {
  const ekipler = [...pano.ekipler].sort(
    (a, b) => (b.oran ?? -1) - (a.oran ?? -1),
  );
  return (
    <section aria-labelledby="ekip-devam" className={KUTU}>
      <div className="mb-5.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="ekip-devam" className="eo-baslik text-foreground">
            Ekiplerin devam oranı
          </h2>
          <p className="mt-0.5 text-body-sm text-muted-foreground">
            Son {HAFTA_SAYISI} haftanın haftalık devam oranı · noktaların
            üstünde o haftanın oranı · sağda son sprintteki değişim
          </p>
        </div>
        <Link
          href={EKRANLAR.kritik_esik.adres}
          title="Eşiği değiştir"
          className="flex items-center gap-1.5 text-label text-muted-foreground hover:text-foreground"
        >
          <i
            aria-hidden="true"
            className="block w-3.5 border-t-2 border-dashed border-destructive"
          />
          Kritik eşik %{esik}
        </Link>
      </div>
      {pano.haftalar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Veri yok</p>
      ) : (
        <div className="overflow-x-auto">
          <div className="flex min-w-3xl flex-col gap-2.5 pt-px">
            <div
              aria-hidden="true"
              className={`${SATIR} px-4.5 pb-1 text-label font-bold text-muted-foreground`}
            >
              <span>Ekip</span>
              <svg
                viewBox="0 0 640 16"
                className="eo-cizgi mx-auto block w-full"
              >
                {pano.haftalar.map((no, i) => (
                  <text
                    key={no}
                    x={haftaX(i)}
                    y="12"
                    textAnchor="middle"
                    fontSize="12"
                    className="fill-muted-foreground font-bold"
                  >
                    {no}. hafta
                  </text>
                ))}
              </svg>
              <span className="text-right">Son sprint</span>
              <span className="text-right">Kritik</span>
            </div>
            <ul className="flex flex-col gap-2.5">
              {ekipler.map((e) => (
                <li
                  key={e.id}
                  className={`${SATIR} rounded-md border border-border bg-card px-4.5 py-2 transition-[translate,border-color] duration-150 hover:-translate-y-px hover:border-brand/45 motion-reduce:transition-none`}
                >
                  <div className="min-w-0">
                    <h3 className="eo-ekip truncate text-foreground">{e.ad}</h3>
                    <p className="text-label font-normal text-muted-foreground">
                      {e.uye} kişi
                    </p>
                  </div>
                  <HaftaCizgisi ekip={e} haftalar={pano.haftalar} esik={esik} />
                  <span className="text-right">
                    {e.fark === null ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <span
                        className={`inline-flex h-5.5 items-center rounded-md px-2 text-label font-bold whitespace-nowrap ${yonu(e.fark).rozet}`}
                      >
                        {yonu(e.fark).ikon} {farkMetni(e.fark)} puan
                      </span>
                    )}
                  </span>
                  <span className="text-right">
                    <KritikRozeti sayi={e.kritik} yok="yok" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}

function HaftaCizgisi({
  ekip,
  haftalar,
  esik,
}: {
  ekip: PanoEkibi;
  haftalar: readonly number[];
  esik: number;
}) {
  const degerler = ekip.haftalik.flatMap((v, i) =>
    v === null ? [] : [{ i, v }],
  );
  // Tasarımın ölçeği: eşik her zaman görünür, alt 4 üst 3 puan pay.
  const lo = Math.min(esik, ...degerler.map((d) => d.v)) - 4;
  const hi = Math.max(esik, ...degerler.map((d) => d.v)) + 3;
  const y = (v: number) => 47 - ((v - lo) / (hi - lo)) * 23;
  const yol = degerler
    .map((d, k) => `${k ? "L" : "M"}${haftaX(d.i)} ${y(d.v).toFixed(1)}`)
    .join(" ");
  const yon = yonu(ekip.fark);
  const ilk = degerler[0];
  const son = degerler.at(-1);
  return (
    <svg
      viewBox="0 0 640 54"
      className="eo-cizgi mx-auto block w-full overflow-visible"
      role="img"
      aria-label={`${ekip.ad} haftalık devam: ${
        haftalar
          .map((no, i) => `${no}. hafta ${yuzdeMetni(ekip.haftalik[i])}`)
          .join(", ") || "veri yok"
      }`}
    >
      <line
        x1="0"
        x2="640"
        y1={y(esik)}
        y2={y(esik)}
        strokeWidth="1.5"
        strokeDasharray="6 6"
        className="stroke-destructive/55"
      />
      {ilk && son && degerler.length > 1 && (
        <>
          <path
            d={`${yol} L${haftaX(son.i)} 54 L${haftaX(ilk.i)} 54 Z`}
            className={yon.dolgu}
            fillOpacity="0.1"
          />
          <path
            d={yol}
            pathLength={1}
            fill="none"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`eo-yol ${yon.cizgi}`}
          />
        </>
      )}
      {degerler.map((d) => {
        const sonuncu = d === son;
        // Yazılan yüzdeyle aynı yuvarlama (lib/durum.ts).
        const dusuk = karsilastirmaOrani(d.v) < esik;
        return (
          <g key={d.i}>
            <circle
              cx={haftaX(d.i)}
              cy={y(d.v)}
              r={sonuncu ? 5 : 3.5}
              strokeWidth="2"
              className={`stroke-card ${dusuk ? "fill-destructive" : sonuncu ? yon.dolgu : "fill-muted-foreground"}`}
            />
            <text
              x={haftaX(d.i)}
              y={y(d.v) - (sonuncu ? 10 : 9)}
              textAnchor="middle"
              fontSize={sonuncu ? 15 : 13}
              strokeWidth="4"
              paintOrder="stroke"
              className={`stroke-card font-mono font-bold ${dusuk ? "fill-sonuc-olumsuz" : sonuncu ? "fill-foreground" : "fill-muted-foreground"}`}
            >
              {yuzdeMetni(d.v)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function KritikRozeti({ sayi, yok }: { sayi: number; yok: string }) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-md px-2.5 text-label font-bold whitespace-nowrap ${
        sayi > 0
          ? "border border-destructive/35 bg-destructive-subtle text-sonuc-olumsuz"
          : "bg-muted text-muted-foreground"
      }`}
    >
      {sayi > 0 ? `${sayi} kişi` : yok}
    </span>
  );
}

function KatilimTablosu({ ekipler }: { ekipler: readonly PanoEkibi[] }) {
  return (
    <section aria-labelledby="ekip-katilim" className={KUTU}>
      <h2 id="ekip-katilim" className="eo-baslik text-foreground">
        Ekiplerin katılımı
      </h2>
      <p className="mt-0.5 mb-4 text-body-sm text-muted-foreground">
        &quot;Son sprint&quot; önceki sprinte göre değişim
      </p>
      <div className="overflow-x-auto">
        <table className="eo-tablo w-full text-body-md">
          <thead>
            <tr className="text-left text-label font-bold text-muted-foreground">
              <th scope="col">Ekip</th>
              <th scope="col" className="text-center">
                Üye
              </th>
              <th scope="col">Program günlerine katılım</th>
              <th scope="col">Diğer etkinliklere katılım</th>
              <th scope="col" className="text-center">
                Kritik eşiğin altında
              </th>
              <th scope="col" className="text-center">
                Son sprint
              </th>
            </tr>
          </thead>
          <tbody>
            {ekipler.map((e) => (
              <tr key={e.id} className="hover:bg-uzerine">
                <th scope="row" className="text-left font-bold text-foreground">
                  {e.ad}
                </th>
                <td className="text-center font-mono">{e.uye}</td>
                <td>
                  <Cubuk oran={e.programGunu} renk="marka" />
                </td>
                <td>
                  <Cubuk oran={e.diger} renk="krem" />
                </td>
                <td className="text-center">
                  <KritikRozeti sayi={e.kritik} yok="—" />
                </td>
                <td className={`text-center font-mono ${yonu(e.fark).yazi}`}>
                  {e.fark === null ? "—" : `${farkMetni(e.fark)} puan`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Cubuk({
  oran,
  renk,
}: {
  oran: number | null;
  renk: "marka" | "krem";
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="eo-cubuk relative block h-2 w-30 overflow-hidden bg-muted"
      >
        <i
          className={`absolute inset-y-0 left-0 block ${RENK[renk].zemin}`}
          style={{ width: `${oran ?? 0}%` }}
        />
      </span>
      <span className="font-mono">{yuzdeMetni(oran)}</span>
    </span>
  );
}
