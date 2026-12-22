"use client";

import { useState, type ReactNode } from "react";

import { AKRAN_ESIGI } from "@/lib/degerlendirme-360/akran-esigi";
import type {
  DonemGorunumu,
  IliskiGorunumu,
} from "@/lib/degerlendirme-360/okuma";

import { KATILIMCI_DETAYI_METINLERI as M } from "./katilimci-detayi";
import {
  adAra,
  akranSayisi,
  degerlendirmeSayisi,
  ekipListesi,
  EKIPLERIN_PROGRAMI,
  etiketliKisiSayisi,
  GIZLI_GUC,
  kimKimeOzeti,
  KOR_NOKTA,
  kisiEtiketleri,
  PROGRAMLAR,
  type DegerlendiriciFiltresi,
  type ProgramKodu,
  type Yon,
} from "./sonuc-sayfalari";
import {
  AD_HUCRESI,
  AramaKutusu,
  ARTI,
  BASLIK,
  Bos,
  farkYaz,
  HUCRE,
  KART,
  KART_BASLIGI,
  ortYaz,
  puanYaz,
  Rozet,
  SAYI,
  Secimler,
  SOLUK,
  TabloKabi,
  VURGU_KART,
} from "./sonuc-parcalari";

const DEGERLENDIRICILER = [
  { deger: "hepsi", ad: "Hepsi" },
  { deger: "teammate", ad: "Akran" },
  { deger: "mentor", ad: "Mentor" },
  { deger: "program_team", ad: "Program yürütücüsü" },
] as const satisfies readonly { deger: DegerlendiriciFiltresi; ad: string }[];
const YONLER = [
  { deger: "aldigi", ad: "Aldığı puan" },
  { deger: "verdigi", ad: "Verdiği puan" },
] as const satisfies readonly { deger: Yon; ad: string }[];

/** 3. sayfa: ekip ve kişi seçilir, kim kime hangi puanı verdi görünür. */
export function KimKime({
  donemler,
  programEkipleri,
  iliskiler,
  donemSecici,
}: {
  donemler: readonly DonemGorunumu[];
  programEkipleri: readonly string[];
  iliskiler: readonly IliskiGorunumu[];
  donemSecici: ReactNode;
}) {
  const puanlar = donemler.flatMap((d) => d.kisiPuanlari);
  const { ekipler, varsayilan } = ekipListesi(
    programEkipleri,
    [...new Set(puanlar.map((p) => p.ekip))].sort((a, b) =>
      a.localeCompare(b, "tr"),
    ),
  );
  const etiketler = kisiEtiketleri(donemler);
  const [program, setProgram] = useState<ProgramKodu>(EKIPLERIN_PROGRAMI);
  const [ekipSecimi, setEkip] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<DegerlendiriciFiltresi>("hepsi");
  const [yon, setYon] = useState<Yon>("aldigi");
  const [arama, setArama] = useState("");
  const [kisiSecimi, setKisi] = useState<string | null>(null);

  const ekip = ekipler.find((e) => e === ekipSecimi) ?? varsayilan;
  const uyeler = puanlar
    .filter((p) => p.ekip === ekip)
    .map((p) => ({ id: p.katilimciId, ad: p.katilimci }));
  const gorunen = adAra(uyeler, arama);
  const kisi = uyeler.find((u) => u.id === kisiSecimi) ?? uyeler[0] ?? null;
  const ozet = kisi ? kimKimeOzeti(iliskiler, kisi.id, yon, filtre) : null;

  if (ekip === null || puanlar.length === 0) {
    return (
      <section className={KART}>
        <Bos>{M.katilimciYok}</Bos>
      </section>
    );
  }

  const sekmeler = (
    <ProgramSekmeleri
      secili={program}
      sec={setProgram}
      kisiSayisi={puanlar.length}
    />
  );
  if (program !== EKIPLERIN_PROGRAMI) {
    return (
      <>
        {sekmeler}
        <section
          className={`${KART} flex min-h-105 flex-col items-center justify-center gap-2.5 text-center`}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-11 fill-none stroke-sonuc-soluk stroke-2"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M8 12h8" />
          </svg>
          <h2 className={KART_BASLIGI}>
            {PROGRAMLAR.find((p) => p.kod === program)?.ad} için henüz
            değerlendirme yok
          </h2>
          <p className="max-w-lg text-body-sm text-sonuc-soluk">
            Bu programın katılımcıları 360&apos;ta bir dönem başlatıldığında
            burada görünür. Katılımcıların programa bağlanması için Ortak
            Veri&apos;de &quot;program&quot; alanının dolu olması gerekir.
          </p>
        </section>
      </>
    );
  }

  const sayi = degerlendirmeSayisi(donemler, iliskiler);
  const akranVerdigi = (id: string) =>
    kimKimeOzeti(iliskiler, id, "verdigi", "teammate");
  const kutucuklar: [string, string, string][] =
    !kisi || !ozet
      ? []
      : yon === "aldigi"
        ? [
            ["Öz puan", puanYaz(ozet.oz), "border-l-sonuc-oz"],
            [
              "Diğerlerinin ortalaması",
              ortYaz(ozet.digerleri),
              "border-l-sonuc-dolu",
            ],
            [
              "Fark (öz − diğerleri)",
              farkYaz(ozet.fark),
              "border-l-sonuc-soluk",
            ],
            [
              "Değerlendiren akran",
              String(akranSayisi(iliskiler, kisi.id)),
              akranSayisi(iliskiler, kisi.id) < AKRAN_ESIGI
                ? "border-l-sonuc-olumsuz"
                : "border-l-sonuc-soluk",
            ],
          ]
        : [
            [
              "Verdiği akran puanı ort.",
              ortYaz(akranVerdigi(kisi.id).digerleri),
              "border-l-sonuc-dolu",
            ],
            [
              "Değerlendirdiği kişi",
              String(akranVerdigi(kisi.id).kisi),
              "border-l-sonuc-soluk",
            ],
            [
              "Ekibin verdiği ort.",
              ortYaz(
                ortalamasi(uyeler.map((u) => akranVerdigi(u.id).digerleri)),
              ),
              "border-l-sonuc-soluk",
            ],
            ["Kendine verdiği", puanYaz(ozet.oz), "border-l-sonuc-oz"],
          ];

  return (
    <>
      {sekmeler}
      <dl
        className={`${VURGU_KART} grid gap-3 sm:grid-cols-2 lg:grid-cols-4`}
        aria-label="Değerlendirme özeti"
      >
        <Sayac
          ad="Programdaki katılımcı"
          deger={puanlar.length}
          alt={`${new Set(puanlar.map((p) => p.ekip)).size} ekip`}
        />
        <Sayac
          ad="Yapılan değerlendirme"
          deger={sayi.yapilan}
          alt={`beklenen ${sayi.beklenen}${sayi.oran === null ? "" : ` · %${sayi.oran}`}`}
        />
        <Sayac
          ad="Kör nokta"
          deger={etiketliKisiSayisi(donemler, KOR_NOKTA)}
          alt="öz, diğerlerinden 1+ yüksek"
          renk="text-sonuc-vurgu"
          cizgi="border-sonuc-vurgu/50"
        />
        <Sayac
          ad="Gizli güç"
          deger={etiketliKisiSayisi(donemler, GIZLI_GUC)}
          alt="öz, diğerlerinden 1+ düşük"
          renk={ARTI}
          cizgi="border-sonuc-olumlu/40"
        />
      </dl>

      <div className={`${KART} flex flex-col gap-3`}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Alan ad="Dönem">{donemSecici}</Alan>
          <span
            aria-hidden="true"
            className="hidden h-5 w-px bg-sonuc-gelismeli lg:block"
          />
          <Alan ad="Ekip">
            <Secimler
              ad="Ekip"
              secenekler={ekipler.map((e) => ({
                deger: e,
                ad: e,
                sayi: puanlar.filter((p) => p.ekip === e).length,
              }))}
              secili={ekip}
              sec={(e) => {
                setEkip(e);
                setKisi(null);
                setArama("");
              }}
            />
          </Alan>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-sonuc-cizgi pt-3">
          <Alan ad="Değerlendirici">
            <Secimler
              ad="Değerlendirici"
              bicim="bolum"
              secenekler={DEGERLENDIRICILER}
              secili={filtre}
              sec={setFiltre}
            />
          </Alan>
          <Alan ad="Yön">
            <Secimler
              bicim="bolum"
              ad="Yön"
              secenekler={YONLER}
              secili={yon}
              sec={setYon}
            />
          </Alan>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[12.5rem_minmax(0,1fr)] min-[90rem]:grid-cols-[17.5rem_minmax(0,1fr)]">
        <section
          aria-labelledby="ekip-uyeleri"
          className={`${KART} flex flex-col gap-3`}
        >
          <h2 id="ekip-uyeleri" className={KART_BASLIGI}>
            {ekip} · {uyeler.length} kişi
          </h2>
          <AramaKutusu deger={arama} degisti={setArama} />
          {gorunen.length === 0 && (
            <Bos>
              {uyeler.length === 0
                ? "Bu ekibin bu dönemde 360° sonucu yok."
                : "Eşleşen katılımcı yok."}
            </Bos>
          )}
          <ul className="flex flex-col gap-2">
            {gorunen.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  aria-pressed={u.id === kisi?.id}
                  onClick={() => setKisi(u.id)}
                  className={`flex w-full items-center gap-2 rounded-sonuc-ic border px-3 py-2.5 text-left transition-colors duration-200 motion-reduce:transition-none ${
                    u.id === kisi?.id
                      ? "border-sonuc-vurgu/70 bg-sonuc-vurgu/10"
                      : "border-sonuc-cizgi bg-sonuc-ic hover:border-sonuc-vurgu-cizgi"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-body-sm font-bold text-foreground">
                      {u.ad}
                    </span>
                    <span className={`block ${SOLUK}`}>
                      {ekip} ·{" "}
                      {yon === "aldigi"
                        ? `${akranSayisi(iliskiler, u.id)} akran`
                        : `${akranVerdigi(u.id).kisi} kişiye verdi`}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-1 empty:hidden">
                      {akranSayisi(iliskiler, u.id) < AKRAN_ESIGI && (
                        <Rozet tur="olumsuz">Akran &lt; {AKRAN_ESIGI}</Rozet>
                      )}
                      {(etiketler.get(u.id) ?? []).map((e) => (
                        <Rozet
                          key={e}
                          tur={e === KOR_NOKTA ? "vurgu" : "olumlu"}
                        >
                          {e}
                        </Rozet>
                      ))}
                    </span>
                  </span>
                  <span
                    className={`text-body-md font-bold text-foreground ${SAYI}`}
                  >
                    {ortYaz(
                      kimKimeOzeti(iliskiler, u.id, yon, filtre).digerleri,
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {kisi && ozet && (
          <section
            aria-labelledby="kisi-puanlari"
            aria-live="polite"
            className={`${KART} flex flex-col gap-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="kisi-puanlari" className={KART_BASLIGI}>
                {kisi.ad} · {yon === "aldigi" ? "aldığı" : "verdiği"} puanlar
              </h2>
              <span className="flex flex-wrap gap-1">
                {(etiketler.get(kisi.id) ?? []).map((e) => (
                  <Rozet key={e} tur={e === KOR_NOKTA ? "vurgu" : "olumlu"}>
                    {e}
                  </Rozet>
                ))}
              </span>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {kutucuklar.map(([ad, deger, cizgi]) => (
                <Kutucuk key={ad} ad={ad} deger={deger} cizgi={cizgi} />
              ))}
            </dl>
            {ozet.satirlar.length === 0 ? (
              <Bos>Bu seçimde değerlendirme yok.</Bos>
            ) : (
              <TabloKabi>
                <thead>
                  <tr>
                    <th scope="col" className={BASLIK}>
                      {yon === "aldigi" ? "Değerlendiren" : "Değerlendirilen"}
                    </th>
                    <th scope="col" className={BASLIK}>
                      Tür
                    </th>
                    {ozet.yetkinlikler.map((y) => (
                      <th
                        key={y}
                        scope="col"
                        className={`${BASLIK} text-center`}
                      >
                        {y}
                      </th>
                    ))}
                    <th scope="col" className={`${BASLIK} text-center`}>
                      Ortalama
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ozet.satirlar.map((i, n) => (
                    <tr
                      key={n}
                      className={i.turKodu === "self" ? "bg-sonuc-oz/10" : ""}
                    >
                      <th
                        scope="row"
                        className={
                          i.turKodu === "self"
                            ? `${HUCRE} font-bold whitespace-nowrap text-sonuc-oz`
                            : AD_HUCRESI
                        }
                      >
                        {yon === "aldigi" ? i.degerlendiren : i.degerlendirilen}
                      </th>
                      <td className={HUCRE}>
                        <Rozet
                          tur={
                            i.turKodu === "self"
                              ? "oz"
                              : i.turKodu === "teammate"
                                ? "vurgu"
                                : i.turKodu === "mentor"
                                  ? "olumlu"
                                  : "notr"
                          }
                        >
                          {i.tur}
                        </Rozet>
                      </td>
                      {ozet.yetkinlikler.map((y) => (
                        <td
                          key={y}
                          className={`${HUCRE} text-center text-label font-bold text-foreground 2xl:text-body-sm ${SAYI}`}
                        >
                          {puanYaz(
                            i.yetkinlikPuanlari.find((p) => p.yetkinlik === y)
                              ?.puan ?? null,
                          )}
                        </td>
                      ))}
                      <td
                        className={`${HUCRE} text-center font-bold text-foreground ${SAYI}`}
                      >
                        {puanYaz(i.ortalama)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </TabloKabi>
            )}
            <p className={SOLUK}>
              Puanlar 360&apos;ın kim kime kayıtlarından gelir, yeniden
              hesaplanmaz. Akran eşiği bu tabloda uygulanmaz. Değerlendirici
              kimliği ve puanı ekip ve program görünümlerinde yer almaz. Kör
              nokta / gizli güç eşiği 1,0.
            </p>
          </section>
        )}
      </div>
    </>
  );
}

const ortalamasi = (d: readonly (number | null)[]) => {
  const dolu = d.filter((x): x is number => x !== null);
  return dolu.length ? dolu.reduce((a, b) => a + b, 0) / dolu.length : null;
};

function ProgramSekmeleri({
  secili,
  sec,
  kisiSayisi,
}: {
  secili: ProgramKodu;
  sec: (kod: ProgramKodu) => void;
  kisiSayisi: number;
}) {
  return (
    <div
      role="group"
      aria-label="Program"
      className="flex w-fit max-w-full flex-wrap gap-1 rounded-sonuc-ic border border-sonuc-cizgi bg-sonuc-gelismeli/50 p-1"
    >
      {PROGRAMLAR.map((p) => (
        <button
          key={p.kod}
          type="button"
          aria-pressed={p.kod === secili}
          onClick={() => sec(p.kod)}
          className={`inline-flex h-10 items-center gap-2 rounded-sm px-4 text-body-sm font-bold whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none ${
            p.kod === secili
              ? "bg-sonuc-dolu text-sonuc-dolu-yazi"
              : "text-foreground hover:bg-sonuc-gelismeli"
          }`}
        >
          {p.ad}
          <span className="text-label font-medium opacity-70">
            {p.kod === EKIPLERIN_PROGRAMI ? `${kisiSayisi} kişi` : "veri yok"}
          </span>
        </button>
      ))}
    </div>
  );
}

function Alan({ ad, children }: { ad: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span className={SOLUK}>{ad}</span>
      {children}
    </div>
  );
}

function Sayac({
  ad,
  deger,
  alt,
  renk = "text-foreground",
  cizgi = "border-sonuc-cizgi",
}: {
  ad: string;
  deger: number;
  alt: string;
  renk?: string;
  cizgi?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-0.5 rounded-sonuc-ic border p-4 ${cizgi}`}
    >
      <dt className="text-label text-muted-foreground">{ad}</dt>
      <dd className={`text-display font-bold ${SAYI} ${renk}`}>{deger}</dd>
      <dd className={SOLUK}>{alt}</dd>
    </div>
  );
}

function Kutucuk({
  ad,
  deger,
  cizgi,
}: {
  ad: string;
  deger: string;
  cizgi: string;
}) {
  return (
    <div
      className={`rounded-sm border border-l-3 border-sonuc-cizgi bg-sonuc-ic px-3 py-2.5 ${cizgi}`}
    >
      <dt className={SOLUK}>{ad}</dt>
      <dd className={`text-heading-lg font-bold text-foreground ${SAYI}`}>
        {deger}
      </dd>
    </div>
  );
}
