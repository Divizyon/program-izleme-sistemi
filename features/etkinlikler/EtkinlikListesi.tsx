"use client";

import { useEffect, useRef, type ReactNode } from "react";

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
    <div className="flex flex-col gap-4">
      {gruplar.map((g) => (
        <section
          key={g.baslangic}
          id={`hafta-${g.baslangic}`}
          aria-labelledby={`hafta-baslik-${g.baslangic}`}
          className="scroll-mt-4"
        >
          <h3
            id={`hafta-baslik-${g.baslangic}`}
            className="border-b-2 border-border pb-1 text-label font-semibold text-muted-foreground tabular-nums"
          >
            Hafta: {g.baslik}
            {g.baslangic === hedef && g.baslangic <= bugun && (
              <span className="ml-2 text-foreground">· Bu hafta</span>
            )}
          </h3>
          {/* Sabit sütunlar 39rem; ad sütunu en az 13rem kalsın diye tablo
              52rem'den daralmaz, kart darsa yatay kaydırılır (#188 QA). */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] table-fixed text-body-md">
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
                      className={`h-10 border-b border-border ${
                        secili ? "bg-nav-active" : "hover:bg-muted"
                      }`}
                    >
                      <th
                        scope="row"
                        className="px-2 py-1 text-left align-top font-normal break-words"
                      >
                        <button
                          type="button"
                          onClick={() => sec(e.id)}
                          aria-pressed={secili}
                          className="text-left font-medium text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
                        >
                          {e.ad}
                        </button>
                        {satirEki && (
                          <div className="text-muted-foreground">
                            {satirEki(e)}
                          </div>
                        )}
                      </th>
                      <td className="px-2 break-words text-muted-foreground">
                        {e.turAdi}
                      </td>
                      <td className="px-2 whitespace-nowrap tabular-nums">
                        {e.tarihMetni} {e.baslangicSaati}
                      </td>
                      <td className="px-2 whitespace-nowrap tabular-nums">
                        {e.tarihMetni} {e.bitisSaati}
                      </td>
                      <td className="px-2 text-right">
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
