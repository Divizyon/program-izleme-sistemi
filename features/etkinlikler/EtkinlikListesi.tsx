"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";

import { DurumRozeti } from "./DurumRozeti";
import {
  etkinlikDurumu,
  haftalaraGrupla,
  konumlanilacakHafta,
  type EkranEtkinligi,
} from "./etkinlikler";

/**
 * Liste görünümü (US-10.1.1): tarih sırasıyla, Pazartesi–Pazar haftalarına
 * gruplu; hafta başlığında tarih aralığı. İlk açılışta bulunulan haftaya
 * kaydırılır (yoksa sonraki ilk haftaya). Satıra tıklayınca detay açılır.
 */
export function EtkinlikListesi({
  etkinlikler,
  simdi,
  bugun,
  seciliId,
  sec,
  satirEki,
}: {
  etkinlikler: readonly EkranEtkinligi[];
  simdi: Date;
  bugun: string;
  seciliId: string | null;
  sec: (id: string) => void;
  /**
   * Etkinlik adının altına eklenen satır (T10.3: kayıt ve katılım). Ayrı
   * sütun açılmaz: sabit genişlikli sütunlar ad sütununu daraltıyordu.
   * Verilmezse liste bugünkü gibi kalır.
   */
  satirEki?: (e: EkranEtkinligi) => ReactNode;
}) {
  const gruplar = haftalaraGrupla(etkinlikler);
  const hedef = konumlanilacakHafta(gruplar, bugun);
  const konumlandi = useRef(false);

  useEffect(() => {
    if (konumlandi.current || hedef === null) return;
    konumlandi.current = true;
    document
      .getElementById(`hafta-${hedef}`)
      ?.scrollIntoView({ block: "start" });
  }, [hedef]);

  return (
    <div className="flex flex-col gap-6">
      {gruplar.map((g) => (
        <section
          key={g.baslangic}
          id={`hafta-${g.baslangic}`}
          aria-labelledby={`hafta-baslik-${g.baslangic}`}
          className="scroll-mt-4"
        >
          <h3
            id={`hafta-baslik-${g.baslangic}`}
            className="flex flex-wrap items-center gap-2 rounded-xl bg-krem px-3 py-2.5 font-heading text-heading-sm text-foreground tabular-nums"
          >
            Hafta: {g.baslik}
            {g.baslangic === hedef && g.baslangic <= bugun && (
              <span className="rounded-full bg-brand px-2.5 py-0.5 font-sans text-body-sm font-medium text-primary-foreground">
                {/* Nokta yalnızca ekran okuyucuda; görünürde çip ayırır. */}
                <span className="sr-only">· </span>Bu hafta
              </span>
            )}
          </h3>
          {/* Sabit sütunlar 39rem; ad sütunu en az 13rem kalsın diye tablo
              52rem'den daralmaz, kart darsa yatay kaydırılır (#188 QA). */}
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-208 table-fixed border-separate border-spacing-0 text-left text-body-md">
              <caption className="sr-only">
                {g.baslik} haftasının etkinlikleri
              </caption>
              <colgroup>
                {/* Tür 16rem'den 10rem'e indi: dar ekranda ad sütunu daralıp
                  adlar tür sütununun üstüne taşıyordu (#188, Selçuk). */}
                <col />
                <col className="w-40" />
                <col className="w-40" />
                <col className="w-40" />
                <col className="w-36" />
              </colgroup>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Etkinlik</th>
                  <th scope="col">Tür</th>
                  <th scope="col">Planlanan başlangıç</th>
                  <th scope="col">Planlanan bitiş</th>
                  <th scope="col">Durum</th>
                </tr>
              </thead>
              <tbody>
                {g.etkinlikler.map((e) => {
                  const secili = e.id === seciliId;
                  return (
                    <tr
                      key={e.id}
                      className={`${SATIR} motion-safe:animate-belir [&>*]:border-b [&>*]:border-border [&>*]:px-3 [&>*]:py-3 ${
                        secili ? "bg-nav-active" : ""
                      }`}
                    >
                      <th
                        scope="row"
                        className={`text-left align-top font-normal break-words ${ILK_HUCRE}`}
                      >
                        <span
                          className={`flex flex-col gap-1 ${ILK_HUCRE_ICERIK}`}
                        >
                          <button
                            type="button"
                            onClick={() => sec(e.id)}
                            aria-pressed={secili}
                            className="w-fit rounded-lg text-left font-medium text-foreground underline-offset-4 hover:underline hover:decoration-primary hover:decoration-2"
                          >
                            {e.ad}
                          </button>
                          {satirEki && (
                            <span className="block text-muted-foreground">
                              {satirEki(e)}
                            </span>
                          )}
                        </span>
                      </th>
                      <td className="break-words text-muted-foreground">
                        {e.turAdi}
                      </td>
                      <td className="whitespace-nowrap tabular-nums">
                        {e.tarihMetni} {e.baslangicSaati}
                      </td>
                      <td className="whitespace-nowrap tabular-nums">
                        {e.tarihMetni} {e.bitisSaati}
                      </td>
                      <td className="text-right">
                        <DurumRozeti durum={etkinlikDurumu(e, simdi)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
