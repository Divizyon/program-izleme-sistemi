"use client";

import { useState } from "react";

import type { DonemGorunumu } from "@/lib/degerlendirme-360/okuma";
import { yetkinlikAdi, yetkinlikSirasi } from "@/lib/yetkinlik-adlari";

import {
  ekipListesi,
  puanDilimi,
  PUAN_DILIMLERI,
  rolSatirlari,
  type RolHucresi,
} from "./sonuc-sayfalari";
import {
  type BaslikYaz,
  Bos,
  FiltreAlani,
  KART,
  puanYazOndalikli,
  SAYI,
  Secimler,
  SOLUK,
} from "./sonuc-parcalari";

const TUM_EKIPLER = "";
const EKIPSIZ = "Ekipsiz";
const ROLLER = [
  { kod: "oz", ad: "Öz" },
  { kod: "akran", ad: "Akran" },
  { kod: "mentor", ad: "Mentor" },
] as const;

/** PUAN_DILIMLERI sırasıyla: kırmızı → nötr → yeşil. */
const DILIM_ZEMINLERI = [
  "bg-sonuc-olumsuz/55",
  "bg-sonuc-olumsuz/25",
  "bg-sonuc-gelismeli/40",
  "bg-sonuc-olumlu/25",
  "bg-sonuc-olumlu/55",
] as const;
const PUANSIZ = "border border-dashed border-sonuc-gelismeli";

/**
 * 4. sayfa: seçili yetkinlikte kişi başına öz, akran ve mentor puanı. Ekipler
 * yan yana, puanın rengi diliminden (tasarım: Ayşegül Avcuoğlu, 23 Aralık).
 * Ekip ve yetkinlik başlık satırındaki "Filtrele" kutusunda.
 */
export function RolSeviyeleri({
  donemler,
  programEkipleri,
  baslik,
}: {
  donemler: readonly DonemGorunumu[];
  programEkipleri: readonly string[];
  baslik: BaslikYaz;
}) {
  const yetkinlikler = [
    ...new Set(
      donemler.flatMap((d) => d.rolSeviyeleri.map((s) => s.yetkinlik)),
    ),
  ].sort(yetkinlikSirasi);
  const [yetkinlikSecimi, setYetkinlik] = useState<string | null>(null);
  const [ekipSecimi, setEkip] = useState(TUM_EKIPLER);

  const yetkinlik =
    yetkinlikler.find((y) => y === yetkinlikSecimi) ?? yetkinlikler[0] ?? null;
  const tum =
    yetkinlik === null
      ? []
      : rolSatirlari(donemler, yetkinlik).map((s) => ({
          ...s,
          ekip: s.ekip ?? EKIPSIZ,
        }));
  const { ekipler } = ekipListesi(
    programEkipleri,
    tum.map((s) => s.ekip),
  );
  const ekip = ekipler.includes(ekipSecimi) ? ekipSecimi : TUM_EKIPLER;
  const gruplar = ekipler
    .filter((e) => ekip === TUM_EKIPLER || e === ekip)
    .map((e) => ({ ekip: e, kisiler: tum.filter((s) => s.ekip === e) }));

  if (yetkinlik === null) {
    return (
      <>
        {baslik()}
        <section aria-label="Role göre seviyeler" className={KART}>
          <Bos>Kayıt yok.</Bos>
        </section>
      </>
    );
  }

  return (
    <>
      {baslik({
        etkin:
          Number(ekip !== TUM_EKIPLER) + Number(yetkinlik !== yetkinlikler[0]),
        filtreler: (
          <>
            <FiltreAlani ad="Ekip">
              <Secimler
                ad="Ekip"
                secenekler={[
                  { deger: TUM_EKIPLER, ad: "Tüm ekipler", sayi: tum.length },
                  ...ekipler.map((e) => ({
                    deger: e,
                    ad: e,
                    sayi: tum.filter((s) => s.ekip === e).length,
                  })),
                ]}
                secili={ekip}
                sec={setEkip}
              />
            </FiltreAlani>
            <FiltreAlani ad="Yetkinlik">
              <Secimler
                ad="Yetkinlik"
                secenekler={yetkinlikler.map((y) => ({
                  deger: y,
                  ad: yetkinlikAdi(y),
                }))}
                secili={yetkinlik}
                sec={setYetkinlik}
              />
            </FiltreAlani>
          </>
        ),
      })}
      <section
        aria-label="Role göre seviyeler"
        className={`${KART} flex flex-col gap-4`}
      >
        <p className="text-body-md text-sonuc-soluk">
          Yetkinlik:{" "}
          <b className="font-bold text-foreground">{yetkinlikAdi(yetkinlik)}</b>
        </p>
        <ul className={`flex flex-wrap gap-x-4 gap-y-1 ${SOLUK}`}>
          {PUAN_DILIMLERI.map((d, i) => (
            <li key={d.ad} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-3 w-5 rounded-xs ${DILIM_ZEMINLERI[i]}`}
              />
              {d.ad}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`h-3 w-5 rounded-xs ${PUANSIZ}`}
            />
            puan yok
          </li>
        </ul>
        <div
          className={`grid gap-x-6 gap-y-5 ${ekip === TUM_EKIPLER ? "lg:grid-cols-2 min-[90rem]:grid-cols-4" : "max-w-xl"}`}
        >
          {gruplar.map((g) => (
            <EkipTablosu key={g.ekip} {...g} />
          ))}
        </div>
      </section>
    </>
  );
}

function EkipTablosu({
  ekip,
  kisiler,
}: {
  ekip: string;
  kisiler: ReturnType<typeof rolSatirlari>;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h3 className="font-heading text-heading-sm font-extrabold text-foreground">
        {ekip}
      </h3>
      {kisiler.length === 0 ? (
        <Bos>Bu dönemde sonuç yok.</Bos>
      ) : (
        <table
          aria-label={ekip}
          className="w-full table-fixed border-separate border-spacing-x-0.5 border-spacing-y-0.5 text-left text-body-sm"
        >
          <thead>
            <tr>
              <th scope="col" className={`py-1 ${SOLUK}`}>
                Katılımcı
              </th>
              {ROLLER.map((r) => (
                <th
                  key={r.kod}
                  scope="col"
                  className={`w-12 py-1 text-center ${SOLUK}`}
                >
                  {r.ad}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {kisiler.map((k) => (
              <tr key={k.id}>
                <th
                  scope="row"
                  className="pr-1 leading-tight font-bold whitespace-normal text-foreground"
                >
                  {k.ad}
                </th>
                {ROLLER.map((r) => (
                  <Hucre key={r.kod} h={k[r.kod]} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** Puan; 360'ın seviye adı ipucunda ve ekran okuyucuda. */
function Hucre({ h }: { h: RolHucresi | null }) {
  const puan = h?.puan ?? null;
  return (
    <td
      title={h?.seviye ?? undefined}
      className={`h-8 rounded-sm text-center font-bold text-foreground ${SAYI} ${puan === null ? PUANSIZ : DILIM_ZEMINLERI[puanDilimi(puan)]}`}
    >
      {puan === null ? (
        <span className="sr-only">puan yok</span>
      ) : (
        <>
          {puanYazOndalikli(puan)}
          {h?.seviye && <span className="sr-only"> {h.seviye}</span>}
        </>
      )}
    </td>
  );
}
