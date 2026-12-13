"use client";

import { useState, useSyncExternalStore } from "react";
import { createPortal, flushSync } from "react-dom";

import {
  csvMetni,
  disaAktarmaBolumleri,
  DISA_AKTARMA_METINLERI as M,
  dosyaAdi,
  ustBilgi,
  type DisaAktarmaGirdisi,
} from "./disa-aktarma";

type Girdi = Omit<DisaAktarmaGirdisi, "disaAktarmaAni">;

const DUGME =
  "inline-flex h-8 items-center justify-center rounded-sm bg-muted px-3 text-body-md font-medium text-foreground hover:bg-muted-hover";

/**
 * "CSV indir" ve "PDF indir" (E5-T08). İkisi de tarayıcıda, ekranda zaten
 * olan veriden üretilir: sunucuya yeni istek gitmez ve dosya ekranda seçili
 * dönemi izler.
 *
 * PDF tarayıcının yazdırma penceresiyle alınır (Selçuk, 13 Aralık). Basılan
 * şey sayfanın kendisi değil, CSV ile aynı bölümlerden kurulan yazdırma
 * raporudur (YazdirmaRaporu): ekrandaki kişi düzeyi tablolar PDF'e giremez.
 * Rapor body'nin doğrudan çocuğu olarak durur; globals.css yazdırırken
 * body'deki öteki her şeyi gizler (Ctrl+P ile yazdırmada da).
 */
export function DisaAktarmaDugmeleri({ girdi }: { girdi: Girdi }) {
  // Raporun dışa aktarma anı; PDF'e basılmadan hemen önce güncellenir.
  const [an, setAn] = useState(() => new Date());

  function csvIndir() {
    const simdi = new Date();
    const blob = new Blob([csvMetni({ ...girdi, disaAktarmaAni: simdi })], {
      type: "text/csv;charset=utf-8",
    });
    const adres = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = adres;
    a.download = dosyaAdi(girdi.donemAdi, simdi);
    a.click();
    // Safari ve Firefox indirmeyi başlatmadan adres iptal olmasın.
    setTimeout(() => URL.revokeObjectURL(adres), 0);
  }

  function pdfIndir() {
    flushSync(() => setAn(new Date()));
    // Gece modunda açık renkli yazı beyaz kâğıtta okunmaz: yazdırırken gündüz.
    const kok = document.documentElement;
    const mod = kok.dataset.mode;
    kok.dataset.mode = "gunduz";
    const geriAl = () => {
      if (mod !== undefined) kok.dataset.mode = mod;
      window.removeEventListener("afterprint", geriAl);
    };
    window.addEventListener("afterprint", geriAl);
    window.print();
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <button type="button" onClick={csvIndir} className={DUGME}>
          {M.dugme}
        </button>
        <button
          type="button"
          onClick={pdfIndir}
          title={M.pdfIpucu}
          className={DUGME}
        >
          {M.pdfDugmesi}
        </button>
      </div>
      <YazdirmaRaporu girdi={{ ...girdi, disaAktarmaAni: an }} />
    </>
  );
}

const abonelikYok = () => () => {};

/** Yalnız yazdırırken görünen rapor; body'ye portal ile eklenir. */
function YazdirmaRaporu({ girdi }: { girdi: DisaAktarmaGirdisi }) {
  // Portal yalnız tarayıcıda: sunucu çiziminde document yok.
  const tarayicida = useSyncExternalStore(
    abonelikYok,
    () => true,
    () => false,
  );
  if (!tarayicida) return null;

  return createPortal(<YazdirmaRaporuIcerigi girdi={girdi} />, document.body);
}

/** Raporun içeriği; CSV ile aynı bölümler (disaAktarmaBolumleri). */
export function YazdirmaRaporuIcerigi({
  girdi,
}: {
  girdi: DisaAktarmaGirdisi;
}) {
  return (
    <div
      data-yazdirma-raporu=""
      className="hidden flex-col gap-4 p-6 text-foreground print:flex"
    >
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">{M.baslik}</h1>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 text-body-md">
          {ustBilgi(girdi).map(([etiket, deger]) => (
            <div key={etiket} className="contents">
              <dt className="text-muted-foreground">{etiket}</dt>
              <dd className="tabular-nums">{deger}</dd>
            </div>
          ))}
        </dl>
        <p className="text-body-sm">{M.olcek}</p>
        <p className="text-body-sm text-muted-foreground">{M.kisiYok}</p>
      </header>
      {disaAktarmaBolumleri(girdi).map((b) => (
        <section
          key={b.baslik}
          className="flex flex-col gap-2 break-inside-avoid-page"
        >
          <h2 className="font-heading text-heading-sm">{b.baslik}</h2>
          {b.notlar.map((n) => (
            <p key={n} className="text-body-sm text-muted-foreground">
              {n}
            </p>
          ))}
          {b.sutunlar.length > 0 && (
            <table className="w-full text-left text-body-sm">
              <thead>
                <tr>
                  {b.sutunlar.map((s) => (
                    <th key={s} scope="col" className="py-1 pr-3">
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.satirlar.length === 0 ? (
                  <tr>
                    <td colSpan={b.sutunlar.length} className="py-1">
                      {M.veriYok}
                    </td>
                  </tr>
                ) : (
                  b.satirlar.map((s, i) => (
                    <tr key={i} className="border-t border-border">
                      {s.map((h, j) => (
                        <td key={j} className="py-1 pr-3 tabular-nums">
                          {h ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </section>
      ))}
    </div>
  );
}
