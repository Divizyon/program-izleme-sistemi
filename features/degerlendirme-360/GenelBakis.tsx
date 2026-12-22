"use client";

import { useState, type ReactNode } from "react";

import {
  PUAN_OLCEGI,
  type DonemSonuclari,
} from "@/lib/degerlendirme-360/donem-sonuclari";
import type { DonemGorunumu } from "@/lib/degerlendirme-360/okuma";
import {
  seciliIterasyonlar,
  type EnvanterVerisi,
} from "@/lib/envanter-ilerlemesi";

import type { Sayilar } from "./ilerlemeyen-yetkinlikler";
import {
  bolumIlerlemeleri,
  ekipKarsilastirmasi,
  ekipListesi,
  envanterOzeti,
  etiketliKisiSayisi,
  GENEL_PUAN,
  GIZLI_GUC,
  KOR_NOKTA,
  ozFarkiOzeti,
  PUAN_BANTLARI,
  puanBandi,
  seviyeDagilimi,
  type BolumIlerlemesi,
} from "./sonuc-sayfalari";
import {
  ARTI,
  Bilgi,
  Bos,
  EKSI,
  farkYaz,
  isaretRengi,
  IC_KUTU,
  ikiHane,
  KART,
  KART_BASLIGI,
  ortYaz,
  SAYI,
  Secimler,
  SOLUK,
} from "./sonuc-parcalari";

const yuzde = (puan: number) =>
  Math.min(
    100,
    Math.max(
      0,
      ((puan - PUAN_OLCEGI.enAz) / (PUAN_OLCEGI.enCok - PUAN_OLCEGI.enAz)) *
        100,
    ),
  );

/** 1. sayfa: dönemin özeti, ekip karşılaştırması, seviyeler ve envanter. */
export function GenelBakis({
  donemler,
  programEkipleri,
  sonuc,
  envanter,
  sprintId,
  ilerleme,
  kisiDuzeyi,
  baslik,
}: {
  donemler: readonly DonemGorunumu[];
  /** Sonucu olmasa da listelenen ekipler (PO, 22 Aralık). */
  programEkipleri: readonly string[];
  sonuc: DonemSonuclari | null;
  envanter: EnvanterVerisi | "hata" | null;
  sprintId: string | null;
  /** İşaretli katılımcı sayıları; işaretler alınamadıysa null. */
  ilerleme: Sayilar | null;
  kisiDuzeyi: boolean;
  /** Başlık çerçevesi; özet kutuları içine konur. */
  baslik: (icerik: ReactNode) => ReactNode;
}) {
  const [ekipSecimi, setEkip] = useState<string | null>(null);
  const { ekipler, varsayilan } = ekipListesi(
    programEkipleri,
    sonuc?.ekipler.map((e) => e.ekip) ?? [],
  );
  const ekip = ekipler.find((e) => e === ekipSecimi) ?? varsayilan;
  const iterasyon =
    envanter === null || envanter === "hata"
      ? null
      : seciliIterasyonlar(envanter, sprintId).secili;
  const env = envanterOzeti(iterasyon);
  const genel = sonuc?.program.genel.toplam ?? { deger: null, sayi: 0 };
  const kisi = donemler.reduce((t, d) => t + d.kisiPuanlari.length, 0);

  return (
    <>
      {baslik(
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Gosterge
            ad="Katılımcıların genel dönem puanı"
            sol={<PuanHalkasi puan={genel.deger} />}
            alt={
              genel.deger === null
                ? "Bu dönemde genel puan yok"
                : `${genel.sayi} katılımcının ortalaması · ${puanBandi(genel.deger).ad}`
            }
          >
            {ortYaz(genel.deger)}
            <span className="text-body-md font-normal text-sonuc-soluk">
              {" "}
              / 5
            </span>
          </Gosterge>
          <Gosterge ad="Bu dönem 360° ile değerlendirilen kişi sayısı">
            {kisiDuzeyi ? ikiHane(kisi) : "—"}
          </Gosterge>
          <Gosterge
            ad="Envanter ilerlemesi (ort.)"
            renk={isaretRengi(env.ortalama)}
            alt={
              env.ortalama === null
                ? "Envanter farkı henüz yok"
                : `Dönem içi · ${env.artan} artış · ${env.sabit} sabit · ${env.azalan} düşüş`
            }
          >
            {farkYaz(env.ortalama)}
          </Gosterge>
          <Gosterge
            ad="Öz algı"
            bilgi="Öz algı: kişinin kendine verdiği puan ile başkalarının (ekip arkadaşları ve mentor) ona verdiği puanın ortalaması arasındaki fark. Fark 1 puan ya da daha fazlaysa kişi kendini farklı görüyor demektir."
            alt="Kendini farklı gören katılımcı · tıkla, ayrıntıya git"
          >
            {kisiDuzeyi ? (
              <span className="flex flex-wrap items-baseline gap-x-4">
                <OzAlgiSayisi
                  sayi={etiketliKisiSayisi(donemler, KOR_NOKTA)}
                  ad="kör nokta"
                  bilgi="Kör nokta: kişi kendine, başkalarının verdiğinden en az 1 puan yüksek veriyor."
                  renk={EKSI}
                />
                <OzAlgiSayisi
                  sayi={etiketliKisiSayisi(donemler, GIZLI_GUC)}
                  ad="gizli güç"
                  bilgi="Gizli güç: kişi kendine, başkalarının verdiğinden en az 1 puan düşük veriyor."
                  renk={ARTI}
                />
              </span>
            ) : (
              "—"
            )}
          </Gosterge>
          <Gosterge
            ad="İlerleme yok · katılımcı"
            alt={
              ilerleme
                ? "Yetkinliğinde ilerleme olmayan · kümülatif"
                : "İlerleme işaretleri henüz alınmadı"
            }
          >
            {ilerleme && kisiDuzeyi ? ikiHane(ilerleme.ilerlemeYok) : "—"}
          </Gosterge>
          <Gosterge
            ad="Geriledi · katılımcı"
            renk={EKSI}
            cizgi="border-sonuc-olumsuz/40"
          >
            {ilerleme && kisiDuzeyi ? ikiHane(ilerleme.geriledi) : "—"}
          </Gosterge>
        </div>,
      )}

      <div className="grid gap-5 min-[90rem]:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]">
        <YetkinlikOrtalamalari
          sonuc={sonuc}
          donemler={donemler}
          ekipler={ekipler}
          ekip={ekip}
          ekipSec={setEkip}
        />
        <SeviyeDagilimiKarti
          donemler={donemler}
          kisiDuzeyi={kisiDuzeyi}
          tumEkipler={ekipler}
          ekip={ekip}
          ekipSec={setEkip}
        />
      </div>

      {kisiDuzeyi && <OzFarkiKarti donemler={donemler} />}
      {envanter !== null && (
        <EnvanterKarti
          hata={envanter === "hata"}
          bolumler={bolumIlerlemeleri(iterasyon)}
        />
      )}
    </>
  );
}

function OzAlgiSayisi({
  sayi,
  ad,
  bilgi,
  renk,
}: {
  sayi: number;
  ad: string;
  bilgi: string;
  renk: string;
}) {
  return (
    <span className="inline-flex items-baseline gap-2">
      <a
        href="#oz-farki"
        title="Öz değerlendirme farkına git"
        className="group/oz inline-flex items-baseline gap-2"
      >
        <span className={renk}>{ikiHane(sayi)}</span>
        <span className="text-body-md font-normal text-sonuc-soluk group-hover/oz:text-foreground group-hover/oz:underline">
          {ad}
        </span>
      </a>
      <Bilgi ad={ad}>{bilgi}</Bilgi>
    </span>
  );
}

function Gosterge({
  ad,
  alt,
  sol,
  bilgi,
  renk = "text-foreground",
  cizgi = "border-sonuc-cizgi",
  children,
}: {
  ad: string;
  alt?: string;
  sol?: ReactNode;
  bilgi?: string;
  renk?: string;
  cizgi?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-4 rounded-sonuc-ic border p-4 text-left ${cizgi}`}
    >
      {sol}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-1.5 text-label text-muted-foreground">
          {ad}
          {bilgi && <Bilgi ad={ad}>{bilgi}</Bilgi>}
        </span>
        <span className={`text-display font-bold ${SAYI} ${renk}`}>
          {children}
        </span>
        {alt && <span className={SOLUK}>{alt}</span>}
      </span>
    </div>
  );
}

function PuanHalkasi({ puan }: { puan: number | null }) {
  return (
    <svg
      viewBox="0 0 60 60"
      aria-hidden="true"
      className="size-21 shrink-0 -rotate-90"
    >
      <circle
        cx="30"
        cy="30"
        r="24"
        fill="none"
        strokeWidth="6"
        className="stroke-sonuc-gelismeli/60"
      />
      {puan !== null && (
        <circle
          cx="30"
          cy="30"
          r="24"
          pathLength={100}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${(puan / PUAN_OLCEGI.enCok) * 100} 100`}
          className="stroke-sonuc-dolu"
        />
      )}
    </svg>
  );
}

const BANT_RENKLERI = [
  "text-sonuc-olumsuz",
  "text-foreground",
  "text-sonuc-vurgu",
] as const;

function YetkinlikOrtalamalari({
  sonuc,
  donemler,
  ekipler,
  ekip,
  ekipSec,
}: {
  sonuc: DonemSonuclari | null;
  donemler: readonly DonemGorunumu[];
  ekipler: readonly string[];
  ekip: string | null;
  ekipSec: (ekip: string) => void;
}) {
  const satirlar =
    sonuc && ekip !== null ? ekipKarsilastirmasi(sonuc, ekip) : [];
  const kisi = donemler
    .flatMap((d) => d.kisiPuanlari)
    .filter((p) => p.ekip === ekip).length;
  const BASLIK = "border-b border-sonuc-cizgi pb-2 align-bottom text-label";
  const HUCRE = "border-b border-sonuc-cizgi py-3";

  return (
    <section
      aria-labelledby="yetkinlik-ortalamalari"
      className={`${KART} flex flex-col gap-4`}
    >
      <h2 id="yetkinlik-ortalamalari" className={KART_BASLIGI}>
        Yetkinliklerde ortalama puan
      </h2>
      {ekip === null ? (
        <Bos>Bu dönemde değerlendirmeye katılan ekip yok.</Bos>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={SOLUK}>Yazılım · ekip</span>
            <Secimler
              ad="Ekip"
              secenekler={ekipler.map((e) => ({ deger: e, ad: e }))}
              secili={ekip}
              sec={ekipSec}
            />
          </div>
          <div className="rounded-sonuc-ic border border-sonuc-cizgi bg-sonuc-ic px-4 py-3 text-label">
            <p className="text-body-sm font-bold text-foreground">
              {ekip}
              <span className="font-normal text-sonuc-soluk">
                {" "}
                ({kisi > 0 ? `${kisi} kişi` : "sonuç yok"})
              </span>
            </p>
            <ul className="mt-1.5 flex flex-wrap gap-y-1 font-normal text-sonuc-soluk">
              {satirlar
                .filter((s) => s.fark !== null)
                .map((s) => (
                  <li
                    key={s.ad}
                    className="mr-4 border-r border-sonuc-gelismeli pr-4 last:mr-0 last:border-0 last:pr-0"
                  >
                    {s.ad}{" "}
                    <strong className="font-bold text-foreground">
                      {farkMetni(s.fark!)}
                    </strong>
                  </li>
                ))}
            </ul>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-120 table-fixed border-separate border-spacing-x-2.5 border-spacing-y-0 text-body-sm">
              <thead>
                <tr>
                  <th scope="col" className={`w-26 ${BASLIK}`}>
                    <span className="sr-only">Yetkinlik</span>
                  </th>
                  <th scope="col" className={BASLIK}>
                    <span className="flex">
                      {PUAN_BANTLARI.map((b, i) => (
                        <span
                          key={b.ad}
                          className={`text-center font-bold ${BANT_RENKLERI[i]}`}
                          style={{
                            width: `${yuzde(b.ust) - yuzde(b.alt)}%`,
                          }}
                        >
                          {b.ad}
                          <span className="block 2xl:inline">
                            <span className="hidden 2xl:inline"> · </span>
                            {b.alt}-{b.ust}
                          </span>
                        </span>
                      ))}
                    </span>
                  </th>
                  <th
                    scope="col"
                    className={`w-20 text-right font-bold text-sonuc-vurgu ${BASLIK}`}
                  >
                    {ekip}
                  </th>
                  <th
                    scope="col"
                    className={`w-14 text-right font-medium text-sonuc-soluk ${BASLIK}`}
                  >
                    Program geneli
                  </th>
                  <th
                    scope="col"
                    className={`w-23 text-right font-medium text-sonuc-soluk ${BASLIK}`}
                  >
                    Fark
                  </th>
                </tr>
              </thead>
              <tbody>
                {satirlar.map((s) => (
                  <tr key={s.ad}>
                    <th
                      scope="row"
                      className={`text-left font-bold whitespace-normal text-foreground ${HUCRE}`}
                    >
                      {s.ad}
                    </th>
                    <td className={HUCRE}>
                      <div
                        aria-hidden="true"
                        className="relative h-2 rounded-hap bg-sonuc-vurgu/10"
                      >
                        {s.ekip !== null && (
                          <div
                            className="h-full rounded-hap bg-sonuc-dolu"
                            style={{ width: `${yuzde(s.ekip)}%` }}
                          />
                        )}
                        {s.program !== null && (
                          <div
                            className="absolute -inset-y-1 w-0.5 bg-foreground"
                            style={{ left: `${yuzde(s.program)}%` }}
                          />
                        )}
                      </div>
                    </td>
                    <td
                      className={`text-right font-bold text-sonuc-vurgu ${HUCRE} ${SAYI}`}
                    >
                      {ortYaz(s.ekip)}
                    </td>
                    <td
                      className={`text-right font-bold text-foreground ${HUCRE} ${SAYI}`}
                    >
                      {ortYaz(s.program)}
                    </td>
                    <td
                      className={`text-right text-label font-bold whitespace-nowrap ${HUCRE} ${s.fark !== null && farkOku(s.fark) === "aynı" ? "text-sonuc-soluk" : isaretRengi(s.fark)}`}
                    >
                      {s.fark === null ? "—" : farkOku(s.fark)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className={`flex flex-wrap gap-x-5 gap-y-1 ${SOLUK}`}>
            <li className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-1.5 w-4 rounded-hap bg-sonuc-dolu"
              />
              Seçili ekibin ortalaması
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="h-3 w-0.5 bg-foreground" />
              Program geneli ortalaması (Yazılım)
            </li>
            <li>Çubuk dikey çizgiyi geçiyorsa ekip programın üstünde</li>
          </ul>
        </>
      )}
    </section>
  );
}

const yuvarlak = (n: number) => Math.round(n * 100) / 100;
const yonFiili = (fark: number) => {
  const f = yuvarlak(fark);
  return f > 0 ? "yükseldi" : f < 0 ? "düştü" : "değişmedi";
};
function farkMetni(fark: number): string {
  const f = yuvarlak(fark);
  if (Math.abs(f) < 0.05) return "programla aynı";
  return `${ortYaz(Math.abs(f))} puan ${f > 0 ? "üstünde" : "altında"}`;
}
function farkOku(fark: number): string {
  const f = yuvarlak(fark);
  if (Math.abs(f) < 0.05) return "aynı";
  return `${f > 0 ? "▲" : "▼"} ${ortYaz(Math.abs(f))} ${f > 0 ? "üstünde" : "altında"}`;
}

/** Seviye renkleri, en yüksekten en düşüğe. */
const SEVIYE_ZEMINLERI = [
  "bg-sonuc-dolu text-sonuc-dolu-yazi",
  "bg-sonuc-yeterli text-page-acik",
  "bg-sonuc-gelismeli text-foreground",
  "bg-muted text-foreground",
] as const;
const seviyeZemini = (i: number) =>
  SEVIYE_ZEMINLERI[Math.min(i, SEVIYE_ZEMINLERI.length - 1)];

function SeviyeDagilimiKarti({
  donemler,
  kisiDuzeyi,
  tumEkipler,
  ekip,
  ekipSec,
}: {
  donemler: readonly DonemGorunumu[];
  kisiDuzeyi: boolean;
  tumEkipler: readonly string[];
  /** Soldaki kartla ortak seçim. */
  ekip: string | null;
  ekipSec: (ekip: string) => void;
}) {
  const yetkinlikler = [
    ...new Set(
      donemler.flatMap((d) => d.kisiSeviyeleri.map((s) => s.yetkinlik)),
    ),
  ].sort((a, b) => a.localeCompare(b, "tr"));
  const konular = [...yetkinlikler, GENEL_PUAN];
  const [secim, setSecim] = useState<string | null>(null);
  const konu = konular.find((k) => k === secim) ?? konular[0];
  const { seviyeler, ekipler: sonuclular } = seviyeDagilimi(donemler, konu);
  const ekipler = tumEkipler.map(
    (ad) =>
      sonuclular.find((e) => e.ekip === ad) ?? {
        ekip: ad,
        kisi: 0,
        sayilar: [],
      },
  );

  return (
    <section
      aria-labelledby="seviye-dagilimi"
      className={`${KART} flex flex-col gap-4`}
    >
      <h2 id="seviye-dagilimi" className={KART_BASLIGI}>
        Seviye dağılımı
      </h2>
      {!kisiDuzeyi ? (
        <Bos>Kişi düzeyi sonuçları görme yetkiniz yok.</Bos>
      ) : (
        <>
          <Secimler
            ad="Yetkinlik"
            bicim="cerceve"
            secenekler={konular.map((k) => ({ deger: k, ad: k }))}
            secili={konu}
            sec={setSecim}
          />
          {sonuclular.length === 0 ? (
            <Bos>Kayıt yok.</Bos>
          ) : (
            <>
              <ul className="-mx-2 flex flex-col gap-1.5">
                {ekipler.map((e) => (
                  <li key={e.ekip}>
                    <button
                      type="button"
                      aria-pressed={e.ekip === ekip}
                      onClick={() => ekipSec(e.ekip)}
                      className={`grid w-full scale-none! grid-cols-[8.75rem_minmax(0,1fr)_2.75rem] items-center gap-2.5 rounded-sonuc-ic border px-2 py-2 text-left transition-colors duration-200 motion-reduce:transition-none ${
                        e.ekip === ekip
                          ? "border-sonuc-vurgu/70 bg-sonuc-vurgu/10"
                          : "border-transparent hover:border-sonuc-vurgu/40 hover:bg-sonuc-vurgu/5"
                      }`}
                    >
                      <span className="min-w-0">
                        <span
                          className={`block text-body-sm font-bold ${e.ekip === ekip ? "text-sonuc-vurgu" : "text-foreground"}`}
                        >
                          {e.ekip}
                        </span>
                        <span className={SOLUK}>
                          {e.kisi > 0 ? `${e.kisi} kişi` : "sonuç yok"}
                        </span>
                      </span>
                      <span className="flex h-7 overflow-hidden rounded-sm bg-sonuc-vurgu/10">
                        {seviyeler.map((s, i) => {
                          if (!e.sayilar[i]) return null;
                          const pay = e.sayilar[i] / e.kisi;
                          return (
                            <span
                              key={s.ad}
                              title={`${s.ad}: ${e.sayilar[i]} kişi`}
                              style={{ width: `${pay * 100}%` }}
                              className={`flex min-w-0 items-center justify-center text-label font-bold whitespace-nowrap ${seviyeZemini(i)}`}
                            >
                              {e.sayilar[i]}
                              {/* Dar parçada yalnız sayı görünür. */}
                              <span className={pay < 0.35 ? "sr-only" : ""}>
                                &nbsp;{s.ad.toLocaleLowerCase("tr")}
                              </span>
                            </span>
                          );
                        })}
                      </span>
                      <span
                        className={`text-right text-body-sm font-bold text-sonuc-vurgu ${SAYI}`}
                      >
                        {e.kisi > 0
                          ? `%${Math.round((e.sayilar[0] / e.kisi) * 100)}`
                          : "—"}
                        <span className={`block font-sans ${SOLUK}`}>
                          {seviyeler[0].ad.toLocaleLowerCase("tr")}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <ul className={`flex flex-wrap gap-x-4 gap-y-1 ${SOLUK}`}>
                {seviyeler.map((s, i) => (
                  <li key={s.ad} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`size-2 rounded-xs ${seviyeZemini(i)}`}
                    />
                    {s.ad}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}

function OzFarkiKarti({ donemler }: { donemler: readonly DonemGorunumu[] }) {
  const o = ozFarkiOzeti(donemler);
  const kutular = [
    ["Kör nokta", "Kendini başkalarından yüksek görüyor", o.korNokta, EKSI],
    ["Gizli güç", "Kendini başkalarından düşük görüyor", o.gizliGuc, ARTI],
    ["Uyumlu", "Fark 1 puandan az", o.uyumlu, "text-foreground"],
    [
      "Hesaplanamadı",
      "Karşılaştırılacak puan yok",
      o.hesaplanamadi,
      "text-sonuc-soluk",
    ],
  ] as const;
  return (
    <section
      id="oz-farki"
      aria-labelledby="oz-farki-baslik"
      className={`${KART} flex scroll-mt-5 flex-col gap-3`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="oz-farki-baslik" className={KART_BASLIGI}>
          Öz değerlendirme farkı
        </h2>
        <p className={SOLUK}>Katılımcı × yetkinlik sayısı</p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kutular.map(([ad, alt, sayi, renk]) => (
          <div
            key={ad}
            className={`flex items-center gap-4 px-4 py-2.5 ${IC_KUTU}`}
          >
            <dd className={`text-heading-lg font-bold ${SAYI} ${renk}`}>
              {sayi}
            </dd>
            <dt className="min-w-0 text-body-sm font-bold text-foreground">
              {ad}
              <span className={`block ${SOLUK}`}>{alt}</span>
            </dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

function EnvanterKarti({
  hata,
  bolumler,
}: {
  hata: boolean;
  bolumler: readonly BolumIlerlemesi[];
}) {
  return (
    <section
      aria-labelledby="envanter-bolumleri"
      className={`${KART} flex flex-col gap-3`}
    >
      <h2 id="envanter-bolumleri" className={KART_BASLIGI}>
        Envanter ilerlemesi · bölüm bazında
      </h2>
      {bolumler.length === 0 ? (
        <Bos>
          {hata
            ? "Envanter verisi okunamadı."
            : "Bu iterasyonda iki envanteri de olan katılımcı yok."}
        </Bos>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            {bolumler.map((b) => (
              <BolumGrafigi key={b.bolum} b={b} />
            ))}
          </div>
          <ul className="flex flex-col gap-1 rounded-sonuc-ic border border-sonuc-cizgi bg-sonuc-ic px-4 py-3 text-body-sm text-muted-foreground">
            {bolumler.map((b) => (
              <li key={b.bolum}>
                <strong className="font-bold text-foreground">{b.bolum}</strong>{" "}
                · Ortalama {ortYaz(b.baslangic)} → {ortYaz(b.bitis)}{" "}
                {yonFiili(b.fark)} · {b.artan} kişi arttı, {b.sabit} kişi aynı,{" "}
                {b.azalan} kişi düştü.
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/**
 * Bölümün dönem başı → dönem sonu çizgisi. Çizim ölçeklenmez (viewBox yok,
 * yatay konumlar yüzde): kart genişleyince yazı ve noktalar büyümez, sayfanın
 * diğer yazılarıyla aynı boyda kalır.
 */
function BolumGrafigi({ b }: { b: BolumIlerlemesi }) {
  const [ipucu, setIpucu] = useState(false);
  const y = (v: number) => 92 - (yuzde(v) / 100) * 74;
  const f = yuvarlak(b.fark);
  return (
    <div className={`flex flex-col gap-2 p-4 ${IC_KUTU}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-heading text-heading-sm font-extrabold text-foreground">
          {b.bolum}
        </h3>
        <p
          className={`text-heading-md font-bold ${SAYI} ${isaretRengi(b.fark)}`}
        >
          {f > 0 ? "▲ " : f < 0 ? "▼ " : ""}
          {farkYaz(b.fark)}
        </p>
      </div>
      <div className="relative">
        <svg
          role="img"
          aria-label={`${b.bolum}: dönem başı ${ortYaz(b.baslangic)}, dönem sonu ${ortYaz(b.bitis)}`}
          className="h-32 w-full"
        >
          {["20%", "80%"].map((x) => (
            <line
              key={x}
              x1={x}
              x2={x}
              y1="10"
              y2="100"
              className="stroke-sonuc-cizgi"
            />
          ))}
          <line
            x1="20%"
            x2="80%"
            y1={y(b.baslangic)}
            y2={y(b.bitis)}
            strokeWidth="3"
            className="stroke-sonuc-dolu"
          />
          <circle
            cx="20%"
            cy={y(b.baslangic)}
            r="6"
            strokeWidth="3"
            className="fill-sonuc-zemin stroke-sonuc-soluk"
          />
          <circle
            cx="80%"
            cy={y(b.bitis)}
            r="6"
            strokeWidth="14"
            onMouseEnter={() => setIpucu(true)}
            onMouseLeave={() => setIpucu(false)}
            className="cursor-pointer fill-sonuc-dolu stroke-transparent"
          />
          <text
            x="20%"
            dx="-14"
            y={y(b.baslangic)}
            textAnchor="end"
            dominantBaseline="central"
            className={`fill-sonuc-soluk text-heading-sm ${SAYI}`}
          >
            {ortYaz(b.baslangic)}
          </text>
          <text
            x="80%"
            dx="14"
            y={y(b.bitis)}
            dominantBaseline="central"
            className={`fill-foreground text-heading-sm ${SAYI}`}
          >
            {ortYaz(b.bitis)}
          </text>
          <text
            x="20%"
            y="118"
            textAnchor="middle"
            className="fill-sonuc-soluk text-label"
          >
            Dönem başı
          </text>
          <text
            x="80%"
            y="118"
            textAnchor="middle"
            className="fill-sonuc-soluk text-label"
          >
            Dönem sonu
          </text>
        </svg>
        {ipucu && (
          <div
            role="status"
            className="pointer-events-none absolute z-10 mt-4 flex w-max -translate-x-1/2 flex-col rounded-sonuc-ic border border-sonuc-cizgi bg-sonuc-ic px-3 py-2 text-label text-sonuc-soluk shadow-md"
            style={{ left: "80%", top: y(b.bitis) }}
          >
            Dönem sonu · {b.bolum}
            <b className="text-body-md text-foreground">
              Ortalama {ortYaz(b.bitis)}
            </b>
            <span className={isaretRengi(b.fark)}>
              {farkYaz(b.fark)} · {b.artan} kişinin sonucu arttı
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
