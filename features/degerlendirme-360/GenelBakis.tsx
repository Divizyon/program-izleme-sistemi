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
import { yetkinlikAdi } from "@/lib/yetkinlik-adlari";

import type { Sayilar } from "./ilerlemeyen-yetkinlikler";
import {
  ekipKarsilastirmasi,
  ekipListesi,
  envanterOzeti,
  ozFarkiOzeti,
  PUAN_BANTLARI,
  puanBandi,
} from "./sonuc-sayfalari";
import {
  type BaslikYaz,
  FiltreAlani,
  VURGU_KART,
  Bilgi,
  Bos,
  EKSI,
  farkYaz,
  isaretRengi,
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

/** 1. sayfa: dönemin özeti ve ekiplerin yetkinlik ortalamaları. */
export function GenelBakis({
  donemler,
  programEkipleri,
  sonuc,
  envanter,
  sprintId,
  ilerleme,
  kisiDuzeyi,
  programAdi,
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
  programAdi: string;
  baslik: BaslikYaz;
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
      {baslik({
        etkin: Number(ekip !== varsayilan),
        filtreler: ekip !== null && (
          <FiltreAlani ad="Ekip">
            <Secimler
              ad="Ekip"
              secenekler={ekipler.map((e) => ({ deger: e, ad: e }))}
              secili={ekip}
              sec={setEkip}
            />
          </FiltreAlani>
        ),
      })}
      <section
        aria-label="Dönem özeti"
        className={`${VURGU_KART} grid gap-3 sm:grid-cols-2 lg:grid-cols-3`}
      >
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
        <Gosterge ad="Değerlendirilen kişi sayısı">
          {kisiDuzeyi ? ikiHane(kisi) : "—"}
        </Gosterge>
        <Gosterge
          ad="Envanter ilerlemesi (ort.)"
          renk={isaretRengi(env.ortalama)}
          alt={
            env.ortalama === null
              ? undefined
              : `Dönem içi · ${env.artan} artış · ${env.sabit} sabit · ${env.azalan} düşüş`
          }
        >
          {farkYaz(env.ortalama)}
        </Gosterge>
        <Gosterge
          ad="Uyumlu öz değerlendirme"
          alt="Fark 1 puandan az · katılımcı × yetkinlik"
        >
          {kisiDuzeyi ? ozFarkiOzeti(donemler).uyumlu : "—"}
        </Gosterge>
        <Gosterge
          ad="İlerleme olmayan katılımcı"
          alt={ilerleme ? undefined : "İlerleme işaretleri henüz alınmadı"}
        >
          {ilerleme && kisiDuzeyi ? ikiHane(ilerleme.ilerlemeYok) : "—"}
        </Gosterge>
        <Gosterge
          ad="Gerileyen katılımcı"
          renk={EKSI}
          cizgi="border-sonuc-olumsuz/40"
        >
          {ilerleme && kisiDuzeyi ? ikiHane(ilerleme.geriledi) : "—"}
        </Gosterge>
      </section>

      <YetkinlikOrtalamalari
        programAdi={programAdi}
        sonuc={sonuc}
        ekipler={ekipler}
        ekip={ekip}
      />
    </>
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
      className={`ic-kutu flex min-w-0 items-center gap-4 rounded-sonuc-ic border p-4 text-left ${cizgi}`}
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
          className="stroke-canli"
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
  programAdi,
  sonuc,
  ekipler,
  ekip,
}: {
  programAdi: string;
  sonuc: DonemSonuclari | null;
  ekipler: readonly string[];
  /** Çubuğun ve fark sütununun ekibi. */
  ekip: string | null;
}) {
  const satirlar =
    sonuc && ekip !== null ? ekipKarsilastirmasi(sonuc, ekip) : [];
  const BASLIK = "border-b border-sonuc-cizgi pb-2 align-bottom text-label";
  const HUCRE = "border-b border-sonuc-cizgi py-3";

  return (
    <section
      aria-labelledby="yetkinlik-ortalamalari"
      className={`${KART} flex flex-col gap-4`}
    >
      <h2 id="yetkinlik-ortalamalari" className={KART_BASLIGI}>
        {programAdi} değerlendirme sonuçları
      </h2>
      {ekip === null ? (
        <Bos>Bu dönemde değerlendirmeye katılan ekip yok.</Bos>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-230 table-fixed border-separate border-spacing-x-2.5 border-spacing-y-0 text-body-sm">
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
                  {ekipler.map((e) => (
                    <th
                      key={e}
                      scope="col"
                      className={`w-24 text-right ${e === ekip ? "font-bold text-sonuc-vurgu" : "font-medium text-foreground"} ${BASLIK}`}
                    >
                      {e}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className={`w-20 text-right font-medium text-sonuc-soluk ${BASLIK}`}
                  >
                    Program geneli
                  </th>
                  <th
                    scope="col"
                    className={`w-28 text-right font-medium text-sonuc-soluk ${BASLIK}`}
                  >
                    Fark
                    <span className="block">{ekip}</span>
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
                      {yetkinlikAdi(s.ad)}
                    </th>
                    <td className={HUCRE}>
                      <div
                        aria-hidden="true"
                        className="relative h-2 rounded-hap bg-sonuc-vurgu/10"
                      >
                        {s.ekip !== null && (
                          <div
                            className="h-full rounded-hap bg-canli"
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
                    {ekipler.map((e) => (
                      <td
                        key={e}
                        className={`text-right font-bold ${e === ekip ? "text-sonuc-vurgu" : "text-foreground"} ${HUCRE} ${SAYI}`}
                      >
                        {ortYaz(s.ekipler.get(e) ?? null)}
                      </td>
                    ))}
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
                className="h-1.5 w-4 rounded-hap bg-canli"
              />
              Seçili ekibin ortalaması
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="h-3 w-0.5 bg-foreground" />
              Program geneli ortalaması
            </li>
            <li>Çubuk dikey çizgiyi geçiyorsa ekip programın üstünde</li>
          </ul>
        </>
      )}
    </section>
  );
}

const yuvarlak = (n: number) => Math.round(n * 100) / 100;
function farkOku(fark: number): string {
  const f = yuvarlak(fark);
  if (Math.abs(f) < 0.05) return "aynı";
  return `${f > 0 ? "▲" : "▼"} ${ortYaz(Math.abs(f))} ${f > 0 ? "üstünde" : "altında"}`;
}
