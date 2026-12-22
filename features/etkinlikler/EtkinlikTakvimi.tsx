"use client";

import { useState } from "react";

import { turGrubuBilgisi } from "@/lib/etkinlik-turu";

import { DurumRozeti } from "./DurumRozeti";
import {
  ayBasligi,
  ayIzgarasi,
  durumAdi,
  ETKINLIK_EKRANI_METINLERI as M,
  etkinlikDurumu,
  HAFTA_GUNLERI,
  HAFTA_GUNLERI_KISA,
  HUCREDE_EN_COK,
  type EkranEtkinligi,
} from "./etkinlikler";

/**
 * Takvim görünümü (US-10.1.5): ay takvimi, gün hücresinde başlangıç saati ve
 * ad, gün içinde saat sırası; sığmayanlar "+N etkinlik daha" ile açılır.
 * Ay geçişi üstteki kartın başlığında (Etkinlikler V1). Durum yazıyla,
 * tür sol kenar rengiyle ve adıyla (ipucu) görünür. Etkinliğe tıklayınca
 * listedekiyle aynı detay açılır.
 */
export function EtkinlikTakvimi({
  ay,
  etkinlikler,
  simdi,
  bugun,
  seciliId,
  sec,
}: {
  /** Gösterilen ayın ilk günü. */
  ay: string;
  etkinlikler: readonly EkranEtkinligi[];
  simdi: Date;
  bugun: string;
  seciliId: string | null;
  sec: (id: string) => void;
}) {
  const [acikGunler, setAcikGunler] = useState<ReadonlySet<string>>(new Set());
  const izgara = ayIzgarasi(ay, etkinlikler);
  const aydaVar = izgara.some((s) => s.some((h) => h.etkinlikler.length > 0));

  return (
    <div className="flex flex-col gap-3">
      {!aydaVar && (
        <p className="text-body-md text-muted-foreground">{M.aydaYok}</p>
      )}

      <div>
        <table className="w-full table-fixed border-separate border-spacing-1 text-body-sm">
          <caption className="sr-only">
            {ayBasligi(ay)} etkinlik takvimi
          </caption>
          <thead>
            <tr className="bg-krem">
              {HAFTA_GUNLERI.map((g, i) => (
                <th
                  key={g}
                  scope="col"
                  abbr={g}
                  title={g}
                  className="truncate border-b-0 px-1.5 py-2.5 text-left font-heading text-heading-sm text-foreground"
                >
                  {HAFTA_GUNLERI_KISA[i]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {izgara.map((satir) => (
              <tr key={satir[0].gun}>
                {satir.map((h) => {
                  const acik = acikGunler.has(h.gun);
                  const gorunen = acik
                    ? h.etkinlikler
                    : h.etkinlikler.slice(0, HUCREDE_EN_COK);
                  const kalan = h.etkinlikler.length - gorunen.length;
                  const gunNo = Number(h.gun.slice(8));
                  return (
                    <td
                      key={h.gun}
                      className={`h-28 overflow-hidden border p-1.5 align-top transition-colors duration-200 motion-reduce:transition-none ${
                        h.gun === bugun
                          ? "border-primary bg-card"
                          : h.buAy
                            ? "border-border bg-card"
                            : "border-transparent bg-muted"
                      }`}
                    >
                      <div
                        className={`mb-1 text-label tabular-nums ${
                          h.gun === bugun
                            ? "inline-flex size-6 items-center justify-center bg-brand font-semibold text-primary-foreground"
                            : h.buAy
                              ? "text-muted-foreground"
                              : "text-muted-foreground opacity-60"
                        }`}
                      >
                        {gunNo}
                        {h.gun === bugun && (
                          <span className="sr-only"> (bugün)</span>
                        )}
                      </div>
                      <ul className="flex flex-col gap-1">
                        {gorunen.map((e) => {
                          const durum = etkinlikDurumu(e, simdi);
                          return (
                            <li key={e.id}>
                              <button
                                type="button"
                                onClick={() => sec(e.id)}
                                aria-pressed={e.id === seciliId}
                                aria-label={`${e.baslangicSaati} ${e.ad}, ${turGrubuBilgisi(e.turGrubu).ad}, ${e.katilim === null && durum === "gerceklesti" ? "Kayıt yok" : durumAdi(durum)}`}
                                title={`${e.baslangicSaati} · ${e.ad} · ${turGrubuBilgisi(e.turGrubu).ad} · ${durumAdi(durum)}`}
                                className={`flex w-full min-w-0 flex-col items-start gap-0.5 overflow-hidden px-1.5 py-1 text-left transition-colors duration-200 motion-reduce:transition-none ${
                                  e.id === seciliId
                                    ? "bg-nav-active"
                                    : "hover:bg-muted"
                                }`}
                              >
                                <span className="w-full truncate" title={e.ad}>
                                  <i
                                    aria-hidden="true"
                                    className={`me-1 inline-block size-2 rounded-full ${turGrubuBilgisi(e.turGrubu).zemin}`}
                                  />
                                  <span className="tabular-nums text-muted-foreground">
                                    {e.baslangicSaati}
                                  </span>{" "}
                                  <span className="font-medium text-foreground">
                                    {e.ad}
                                  </span>
                                </span>
                                <DurumRozeti
                                  durum={durum}
                                  kayitYok={e.katilim === null}
                                />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      {kalan > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setAcikGunler((s) => new Set(s).add(h.gun))
                          }
                          className="mt-1 px-1.5 text-body-sm font-medium text-foreground underline decoration-gri-dolgu underline-offset-2 hover:decoration-2"
                        >
                          {M.dahaFazla(kalan)}
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
