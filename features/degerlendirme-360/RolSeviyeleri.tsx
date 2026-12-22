"use client";

import { useState } from "react";

import type { DonemGorunumu } from "@/lib/degerlendirme-360/okuma";

import {
  adAra,
  ekipListesi,
  rolSatirlari,
  type RolHucresi,
} from "./sonuc-sayfalari";
import {
  AD_HUCRESI,
  AramaKutusu,
  BASLIK,
  Bos,
  type BaslikYaz,
  FiltreAlani,
  HUCRE,
  KART,
  KART_BASLIGI,
  puanYazOndalikli,
  Rozet,
  SAYI,
  Sayfalama,
  Secimler,
  TabloKabi,
} from "./sonuc-parcalari";

const SAYFA_BOYU = 20;
const TUM_EKIPLER = "";
/** 4. sayfa: kişi başına öz, akran ve mentor puanı ile 360'ın rol seviyesi. */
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
  ].sort((a, b) => a.localeCompare(b, "tr"));
  const [yetkinlikSecimi, setYetkinlik] = useState<string | null>(null);
  const [ekipSecimi, setEkip] = useState(TUM_EKIPLER);
  const [arama, setArama] = useState("");
  const [sayfaNo, setSayfaNo] = useState(1);

  const yetkinlik =
    yetkinlikler.find((y) => y === yetkinlikSecimi) ?? yetkinlikler[0] ?? null;
  const tum = yetkinlik === null ? [] : rolSatirlari(donemler, yetkinlik);
  const enYuksek = (rol: "oz" | "akran" | "mentor") =>
    Math.max(...tum.map((s) => s[rol]?.sira ?? 0));
  const { ekipler } = ekipListesi(
    programEkipleri,
    tum.flatMap((s) => (s.ekip === null ? [] : [s.ekip])),
  );
  const ekip = ekipler.includes(ekipSecimi) ? ekipSecimi : TUM_EKIPLER;
  const satirlar = adAra(
    tum.filter((s) => ekip === TUM_EKIPLER || s.ekip === ekip),
    arama,
  );
  const sayfaSayisi = Math.max(1, Math.ceil(satirlar.length / SAYFA_BOYU));
  const sayfa = Math.min(sayfaNo, sayfaSayisi);
  const bas = (sayfa - 1) * SAYFA_BOYU;
  const gorunen = satirlar.slice(bas, bas + SAYFA_BOYU);

  return (
    <>
      {baslik({
        etkin: Number(yetkinlikSecimi !== null) + Number(ekip !== TUM_EKIPLER),
        filtreler: yetkinlik !== null && (
          <>
            <FiltreAlani ad="Yetkinlik">
              <Secimler
                ad="Yetkinlik"
                secenekler={yetkinlikler.map((y) => ({ deger: y, ad: y }))}
                secili={yetkinlik}
                sec={setYetkinlik}
              />
            </FiltreAlani>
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
                sec={(e) => {
                  setEkip(e);
                  setSayfaNo(1);
                }}
              />
            </FiltreAlani>
          </>
        ),
      })}
      <section
        aria-labelledby="rol-seviyeleri"
        className={`${KART} flex flex-col gap-4`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="rol-seviyeleri" className={KART_BASLIGI}>
            Role göre seviyeler{yetkinlik !== null && ` · ${yetkinlik}`}
          </h2>
          {yetkinlik !== null && (
            <AramaKutusu
              deger={arama}
              degisti={(d) => {
                setArama(d);
                setSayfaNo(1);
              }}
              className="w-48"
            />
          )}
        </div>
        {yetkinlik === null ? (
          <Bos>Kayıt yok.</Bos>
        ) : (
          <>
            {satirlar.length === 0 ? (
              <Bos>Eşleşen katılımcı yok.</Bos>
            ) : (
              <TabloKabi>
                <thead>
                  <tr>
                    {["Katılımcı", "Ekip", "Öz", "Akran", "Mentor"].map((b) => (
                      <th key={b} scope="col" className={BASLIK}>
                        {b}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {gorunen.map((s) => (
                    <tr key={s.id}>
                      <th scope="row" className={AD_HUCRESI}>
                        {s.ad}
                      </th>
                      <td className={`${HUCRE} text-sonuc-soluk`}>
                        {s.ekip ?? "—"}
                      </td>
                      <Hucre h={s.oz} enYuksek={enYuksek("oz")} />
                      <Hucre h={s.akran} enYuksek={enYuksek("akran")} akran />
                      <Hucre h={s.mentor} enYuksek={enYuksek("mentor")} />
                    </tr>
                  ))}
                </tbody>
              </TabloKabi>
            )}
            <Sayfalama sayfa={sayfa} sayfaSayisi={sayfaSayisi} git={setSayfaNo}>
              {satirlar.length === 0
                ? "0 katılımcı"
                : `${bas + 1}–${bas + gorunen.length} / ${satirlar.length} katılımcı`}
              {ekip !== TUM_EKIPLER && ` · ${ekip}`}
            </Sayfalama>
          </>
        )}
      </section>
    </>
  );
}

/** Puan ve 360'ın seviyesi; en düşük seviye kırmızı, üstü sarı zeminli. */
function Hucre({
  h,
  enYuksek,
  akran = false,
}: {
  h: RolHucresi | null;
  /** Bu roldeki en yüksek seviyenin sırası. */
  enYuksek: number;
  akran?: boolean;
}) {
  // Üç seviyeli rolde orta seviye daha soluk.
  const enUst = h?.sira == null || h.sira >= enYuksek;
  const yetersiz = akran && h !== null && h.puan === null;
  return (
    <td className={HUCRE}>
      <span className="flex items-center gap-2.5">
        <span className={`w-10 font-bold text-foreground ${SAYI}`}>
          {puanYazOndalikli(h?.puan ?? null)}
        </span>
        {yetersiz ? (
          <Rozet tur="notr">yetersiz</Rozet>
        ) : (
          h?.seviye && (
            <Rozet tur={h.sira === 1 ? "olumsuz" : enUst ? "vurgu" : "soluk"}>
              {h.seviye.toLocaleLowerCase("tr")}
            </Rozet>
          )
        )}
      </span>
    </td>
  );
}
