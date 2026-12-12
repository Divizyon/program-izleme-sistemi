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
  /** Satırın sonuna eklenen sütun (T10.3: kayıt ve katılım). Verilmezse sütun yok. */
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
          <table className="w-full table-fixed text-body-md">
            <caption className="sr-only">
              {g.baslik} haftasının etkinlikleri
            </caption>
            <colgroup>
              <col />
              <col className="w-64" />
              <col className="w-40" />
              <col className="w-40" />
              <col className="w-36" />
              {satirEki && <col className="w-72" />}
            </colgroup>
            <thead className="sr-only">
              <tr>
                <th scope="col">Etkinlik</th>
                <th scope="col">Tür</th>
                <th scope="col">Planlanan başlangıç</th>
                <th scope="col">Planlanan bitiş</th>
                <th scope="col">Durum</th>
                {satirEki && <th scope="col">Kayıt ve katılım</th>}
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
                    <th scope="row" className="px-2 text-left font-normal">
                      <button
                        type="button"
                        onClick={() => sec(e.id)}
                        aria-pressed={secili}
                        className="text-left font-medium text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
                      >
                        {e.ad}
                      </button>
                    </th>
                    <td className="px-2 text-muted-foreground">{e.turAdi}</td>
                    <td className="px-2 whitespace-nowrap tabular-nums">
                      {e.tarihMetni} {e.baslangicSaati}
                    </td>
                    <td className="px-2 whitespace-nowrap tabular-nums">
                      {e.tarihMetni} {e.bitisSaati}
                    </td>
                    <td className="px-2 text-right">
                      <DurumRozeti durum={etkinlikDurumu(e, simdi)} />
                    </td>
                    {satirEki && <td className="px-2 py-1">{satirEki(e)}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
