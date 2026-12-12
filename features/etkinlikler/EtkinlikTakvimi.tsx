"use client";

import { useState } from "react";

import { DurumRozeti } from "./DurumRozeti";
import {
  ayBasligi,
  ayIzgarasi,
  durumAdi,
  ETKINLIK_EKRANI_METINLERI as M,
  etkinlikDurumu,
  HAFTA_GUNLERI,
  HUCREDE_EN_COK,
  type EkranEtkinligi,
} from "./etkinlikler";

const DUGME =
  "inline-flex h-8 items-center justify-center rounded-sm bg-muted px-3 text-body-sm font-medium text-foreground hover:bg-muted-hover";

/**
 * Takvim görünümü (US-10.1.5): ay takvimi, gün hücresinde başlangıç saati ve
 * ad, gün içinde saat sırası; sığmayanlar "+N etkinlik daha" ile açılır.
 * Önceki ay / Sonraki ay / Bugün gösterilen ayı değiştirir ve tarih
 * filtresinin yerine geçer (ayDegistir). Durum yazıyla görünür. Etkinliğe
 * tıklayınca listedekiyle aynı detay açılır.
 */
export function EtkinlikTakvimi({
  ay,
  etkinlikler,
  simdi,
  bugun,
  seciliId,
  sec,
  ayDegistir,
}: {
  /** Gösterilen ayın ilk günü. */
  ay: string;
  etkinlikler: readonly EkranEtkinligi[];
  simdi: Date;
  bugun: string;
  seciliId: string | null;
  sec: (id: string) => void;
  ayDegistir: (yon: -1 | 1 | "bugun") => void;
}) {
  const [acikGunler, setAcikGunler] = useState<ReadonlySet<string>>(new Set());
  const izgara = ayIzgarasi(ay, etkinlikler);
  const aydaVar = izgara.some((s) => s.some((h) => h.etkinlikler.length > 0));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-heading text-heading-md" aria-live="polite">
          {ayBasligi(ay)}
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={DUGME}
            onClick={() => ayDegistir(-1)}
          >
            Önceki ay
          </button>
          <button
            type="button"
            className={DUGME}
            onClick={() => ayDegistir("bugun")}
          >
            Bugün
          </button>
          <button type="button" className={DUGME} onClick={() => ayDegistir(1)}>
            Sonraki ay
          </button>
        </div>
      </div>

      {!aydaVar && (
        <p className="text-body-md text-muted-foreground">{M.aydaYok}</p>
      )}

      <table className="w-full table-fixed border-collapse text-body-sm">
        <caption className="sr-only">{ayBasligi(ay)} etkinlik takvimi</caption>
        <thead>
          <tr>
            {HAFTA_GUNLERI.map((g) => (
              <th
                key={g}
                scope="col"
                className="border-b-2 border-border px-2 py-1 text-left text-label font-semibold text-muted-foreground"
              >
                {g}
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
                    className={`h-28 border border-border p-1 align-top ${
                      h.buAy ? "bg-card" : "bg-muted"
                    }`}
                  >
                    <div
                      className={`mb-1 text-label tabular-nums ${
                        h.gun === bugun
                          ? "font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-2"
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
                              aria-label={`${e.baslangicSaati} ${e.ad}, ${durumAdi(durum)}`}
                              className={`flex w-full flex-col items-start gap-0.5 rounded-sm px-1 py-0.5 text-left ${
                                e.id === seciliId
                                  ? "bg-nav-active"
                                  : "hover:bg-muted"
                              }`}
                            >
                              <span className="w-full truncate" title={e.ad}>
                                <span className="tabular-nums text-muted-foreground">
                                  {e.baslangicSaati}
                                </span>{" "}
                                <span className="font-medium text-foreground">
                                  {e.ad}
                                </span>
                              </span>
                              <DurumRozeti durum={durum} />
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
                        className="mt-1 text-body-sm font-medium text-foreground underline decoration-primary underline-offset-2"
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
  );
}
