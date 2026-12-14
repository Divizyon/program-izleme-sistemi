"use client";

import { useState } from "react";

import { BaslikIpucu } from "@/components/BaslikIpucu";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";

import {
  SONUC_TURLERI,
  SONUC_TURU_ADLARI,
  SONUC_YOK,
  genelSatirAdi,
  puanMetni,
  sayiMetni,
  type DonemSonuclari,
  type Ortalama,
  type SonucTuru,
} from "./donem-sonuclari";

const SECIM =
  "h-10 rounded-full border border-border bg-card px-4 text-body-md text-foreground transition-colors duration-200 ease-out hover:bg-muted focus-visible:border-ring motion-reduce:transition-none";
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";
const HUCRE = "border-b border-border px-3 py-3";
const KART =
  "rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir";

/**
 * Program ve ekip dönem sonuçları (E5-T02). Sonuç seçilen dönem (E5-T01) için
 * sunucuda hesaplanır (okuma.ts); buraya yalnız sonuç gelir: türe göre program
 * değerleri, ekipte 360'ın hazır değerleri. Birikim, değerlendirici kimliği ve
 * tek tek puan yoktur. Program ve ekip sonucu aynı yetkinlik satırında yan yana; her
 * değerin yanında ölçek ve katılımcı sayısı.
 */
export function ProgramEkipSonuclari({
  sonuc,
}: {
  sonuc: DonemSonuclari | null;
}) {
  const [tur, setTur] = useState<SonucTuru>("toplam");
  const [seciliEkip, setSeciliEkip] = useState<string | null>(null);
  const ekip =
    sonuc?.ekipler.find((e) => e.ekip === seciliEkip) ??
    sonuc?.ekipler.find((e) => e.sonucVar) ??
    sonuc?.ekipler[0] ??
    null;
  const ekipTuruGelmiyor = tur !== "toplam";

  if (sonuc === null || sonuc.ekipler.length === 0) {
    return (
      <section className={`flex flex-col gap-3 ${KART}`}>
        <h2 className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary">
          Program ve ekip sonuçları
        </h2>
        <p className="text-body-md text-muted-foreground">
          Bu dönemde değerlendirmeye katılan ekip yok.
        </p>
      </section>
    );
  }

  return (
    <section className={`flex flex-col gap-4 ${KART}`}>
      <BaslikIpucu
        duzey={2}
        baslik="Program ve ekip sonuçları"
        aciklama={[
          "Program sonucu, geçerli puanı olan katılımcıların ortalamasıdır.",
          "Ekip sonucu (yetkinlik bazlı ve genel dönem puanına dayalı ekip ortalaması) 360°'tan hazır gelir.",
          "Akranı 3'ten az olan katılımcı akran ve genel dönem puanında sayılmaz.",
        ]}
      />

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

      <div className="-mx-1 overflow-x-auto px-1">
        <table className="w-full border-separate border-spacing-0 text-left text-body-md">
          <caption className="sr-only">
            {SONUC_TURU_ADLARI[tur]} sonuçları: program ve{" "}
            {ekip?.ekip ?? "ekip"}
          </caption>
          <thead>
            <tr className="bg-krem">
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
            {sonuc.program.yetkinlikler.map((p, i) => {
              const e = ekip?.yetkinlikler.find((y) => y.id === p.id);
              return (
                <tr
                  key={p.id}
                  style={{ animationDelay: `${120 + i * 45}ms` }}
                  className={`${SATIR} motion-safe:animate-belir`}
                >
                  <th
                    scope="row"
                    className={`${HUCRE} ${ILK_HUCRE} font-medium whitespace-nowrap text-foreground`}
                  >
                    <span
                      className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}
                    >
                      {p.ad}
                    </span>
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
            <tr className={`${SATIR} motion-safe:animate-belir`}>
              <th
                scope="row"
                className={`${HUCRE} ${ILK_HUCRE} font-heading text-heading-sm whitespace-nowrap text-foreground`}
              >
                <span className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}>
                  {genelSatirAdi(tur)}
                </span>
              </th>
              <Deger o={sonuc.program.genel[tur]} />
              {ekip && !ekip.sonucVar ? (
                <td className={`${HUCRE} text-muted-foreground`}>
                  {SONUC_YOK}
                </td>
              ) : (
                <Deger o={ekip?.genel[tur] ?? { deger: null, sayi: 0 }} />
              )}
            </tr>
          </tbody>
        </table>
      </div>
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
            : "font-heading text-heading-sm text-foreground tabular-nums"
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
