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
  HUCRE,
  KART,
  KART_BASLIGI,
  puanYazOndalikli,
  Rozet,
  SAYI,
  Secimler,
  SOLUK,
  TabloKabi,
} from "./sonuc-parcalari";

const SAYFA_BOYU = 20;
const TUM_EKIPLER = "";
const DUGME =
  "inline-flex h-7 min-w-8 items-center justify-center rounded-hap border px-3 text-label font-bold transition-colors duration-200 disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none";

/** 4. sayfa: kişi başına öz, akran ve mentor puanı ile 360'ın rol seviyesi. */
export function RolSeviyeleri({
  donemler,
  programEkipleri,
}: {
  donemler: readonly DonemGorunumu[];
  programEkipleri: readonly string[];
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
    <section
      aria-labelledby="rol-seviyeleri"
      className={`${KART} flex flex-col gap-4`}
    >
      <h2 id="rol-seviyeleri" className={KART_BASLIGI}>
        Role göre seviyeler
      </h2>
      {yetkinlik === null ? (
        <Bos>Kayıt yok.</Bos>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Secimler
              ad="Yetkinlik"
              secenekler={yetkinlikler.map((y) => ({ deger: y, ad: y }))}
              secili={yetkinlik}
              sec={setYetkinlik}
            />
            <span
              aria-hidden="true"
              className="hidden h-5 w-px bg-sonuc-gelismeli 2xl:block"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={SOLUK}>Yazılım · ekip</span>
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
            </div>
            <AramaKutusu
              deger={arama}
              degisti={(d) => {
                setArama(d);
                setSayfaNo(1);
              }}
              className="ml-auto w-48"
            />
          </div>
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
          <nav
            aria-label="Sayfalar"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <span className={SOLUK}>
              {satirlar.length === 0
                ? "0 katılımcı"
                : `${bas + 1}–${bas + gorunen.length} / ${satirlar.length} katılımcı`}
              {` · ${ekip === TUM_EKIPLER ? "Yazılım programı" : ekip}`}
            </span>
            {sayfaSayisi > 1 && (
              <span className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={sayfa === 1}
                  onClick={() => setSayfaNo(sayfa - 1)}
                  className={`${DUGME} border-sonuc-cizgi bg-sonuc-ic text-foreground hover:border-sonuc-vurgu-cizgi`}
                >
                  ‹ Önceki
                </button>
                {Array.from({ length: sayfaSayisi }, (_, i) => i + 1).map(
                  (n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`${n}. sayfa`}
                      aria-current={n === sayfa ? "page" : undefined}
                      onClick={() => setSayfaNo(n)}
                      className={`${DUGME} ${
                        n === sayfa
                          ? "border-transparent bg-sonuc-dolu text-sonuc-dolu-yazi"
                          : "border-sonuc-cizgi bg-sonuc-ic text-foreground hover:border-sonuc-vurgu-cizgi"
                      }`}
                    >
                      {n}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  disabled={sayfa === sayfaSayisi}
                  onClick={() => setSayfaNo(sayfa + 1)}
                  className={`${DUGME} border-sonuc-cizgi bg-sonuc-ic text-foreground hover:border-sonuc-vurgu-cizgi`}
                >
                  Sonraki ›
                </button>
              </span>
            )}
          </nav>
        </>
      )}
    </section>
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
