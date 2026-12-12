"use client";

import { useState } from "react";

import {
  EKIP_HESABI_ACIK,
  SONUC_TURLERI,
  SONUC_TURU_ADLARI,
  SONUC_YOK,
  donemSonuclari,
  puanMetni,
  sayiMetni,
  type DonemSonucBloklari,
  type Ortalama,
  type SonucTuru,
} from "./donem-sonuclari";

const SECIM =
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";
const BASLIK = "whitespace-nowrap py-2 pr-4 text-label text-muted-foreground";
const HUCRE = "py-2 pr-4";

/**
 * Program ve ekip dönem sonuçları (E5-T02). Seçilen dönemin (E5-T01) ekip
 * blokları istemcide birleştirilir; değerlendirici kimliği ve tek tek puan
 * yoktur. Program ve ekip sonucu aynı yetkinlik satırında yan yana; her
 * değerin yanında ölçek ve katılımcı sayısı.
 */
export function ProgramEkipSonuclari({
  bloklar,
}: {
  bloklar: readonly DonemSonucBloklari[];
}) {
  const sonuc = donemSonuclari(bloklar);
  const [tur, setTur] = useState<SonucTuru>("toplam");
  const [seciliEkip, setSeciliEkip] = useState<string | null>(null);
  const ekip =
    sonuc.ekipler.find((e) => e.ekip === seciliEkip) ??
    sonuc.ekipler.find((e) => e.sonucVar) ??
    sonuc.ekipler[0] ??
    null;
  const ekipTuruGelmiyor = !EKIP_HESABI_ACIK && tur !== "toplam";

  if (sonuc.ekipler.length === 0) {
    return (
      <section className="flex flex-col gap-2 rounded-md border border-border bg-card p-4 shadow-card">
        <h2 className="text-heading-md">Program ve ekip sonuçları</h2>
        <p className="text-body-md text-muted-foreground">
          Bu dönemde değerlendirmeye katılan ekip yok.
        </p>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
      <header className="flex flex-col gap-1">
        <h2 className="text-heading-md">Program ve ekip sonuçları</h2>
        <p className="text-body-md text-muted-foreground">
          Program sonucu, geçerli puanı olan katılımcıların ortalamasıdır.
          Yetkinlik bazlı ekip ortalaması 360°&apos;tan gelir. Akranı 3&apos;ten
          az olan katılımcı akran ve genel dönem puanında sayılmaz.
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
          Değerlendirici türü
          <select
            value={tur}
            onChange={(e) => setTur(e.target.value as SonucTuru)}
            className={SECIM}
          >
            {SONUC_TURLERI.map((t) => (
              <option key={t} value={t}>
                {SONUC_TURU_ADLARI[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
          Ekip
          <select
            value={ekip?.ekip ?? ""}
            onChange={(e) => setSeciliEkip(e.target.value)}
            className={SECIM}
          >
            {sonuc.ekipler.map((e) => (
              <option key={e.ekip} value={e.ekip}>
                {e.sonucVar ? e.ekip : `${e.ekip} (${SONUC_YOK})`}
              </option>
            ))}
          </select>
        </label>
      </div>

      {ekipTuruGelmiyor && (
        <p role="status" className="text-body-md text-muted-foreground">
          Değerlendirici türüne göre ekip sonucu 360°&apos;tan gelmiyor; ekip
          sütununda &quot;veri yok&quot; yazar.
        </p>
      )}

      <table className="w-full text-left text-body-md">
        <caption className="sr-only">
          {SONUC_TURU_ADLARI[tur]} sonuçları: program ve {ekip?.ekip ?? "ekip"}
        </caption>
        <thead>
          <tr className="border-b-2 border-border">
            <th scope="col" className={BASLIK}>
              Yetkinlik
            </th>
            <th scope="col" className={BASLIK}>
              Program
            </th>
            <th scope="col" className={BASLIK}>
              {ekip?.ekip ?? "Ekip"}
            </th>
          </tr>
        </thead>
        <tbody>
          {sonuc.program.yetkinlikler.map((p) => {
            const e = ekip?.yetkinlikler.find((y) => y.id === p.id);
            return (
              <tr
                key={p.id}
                className="border-b border-border last:border-0 hover:bg-muted"
              >
                <th
                  scope="row"
                  className={`${HUCRE} whitespace-nowrap font-medium`}
                >
                  {p.ad}
                </th>
                <Deger o={p.turler[tur]} />
                {ekip && !ekip.sonucVar ? (
                  <td className={`${HUCRE} text-muted-foreground`}>
                    {SONUC_YOK}
                  </td>
                ) : (
                  <Deger o={e?.turler[tur] ?? { deger: null, sayi: 0 }} />
                )}
              </tr>
            );
          })}
          <tr className="border-t-2 border-border">
            <th
              scope="row"
              className={`${HUCRE} whitespace-nowrap font-medium`}
            >
              Genel dönem puanı
            </th>
            <Deger o={sonuc.program.genel[tur]} />
            {ekip && !ekip.sonucVar ? (
              <td className={`${HUCRE} text-muted-foreground`}>{SONUC_YOK}</td>
            ) : (
              <Deger o={ekip?.genel[tur] ?? { deger: null, sayi: 0 }} />
            )}
          </tr>
        </tbody>
      </table>
      {!EKIP_HESABI_ACIK && (
        <p className="text-body-sm text-muted-foreground">
          Genel dönem puanına dayalı ekip ortalaması 360°&apos;tan gelmiyor.
        </p>
      )}
    </section>
  );
}

function Deger({ o }: { o: Ortalama }) {
  const sayi = sayiMetni(o);
  return (
    <td className={HUCRE}>
      <span
        className={
          o.deger === null
            ? "text-muted-foreground"
            : "tabular-nums font-medium"
        }
      >
        {puanMetni(o.deger)}
      </span>
      {sayi && (
        <span className="block text-body-sm text-muted-foreground tabular-nums">
          {sayi}
        </span>
      )}
    </td>
  );
}
