"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";

import { Ikon } from "@/components/Ikon";
import type { DegisimYonu } from "@/lib/degisim";

/** Destedeki bir kart (sunucudan gelir; yalnız ekip düzeyi). */
export interface DesteKarti {
  anahtar: string;
  baslik: string;
  etiket: string;
  nedenler: string[];
  devam: {
    oranMetni: string;
    degisim: { yon: DegisimYonu; ikon: string | null; metin: string } | null;
  } | null;
  adres: string;
  adresAdi: string;
}

/** Arkada görünen en çok kart (öndeki hariç). */
const ARKADA = 2;
/** Arkadaki her kart bu kadar yukarıda ve küçük durur. */
const KAYMA_PX = 12;
const KUCULME = 0.045;
/** Öndeki kartın arkaya gitme animasyonu (globals.css · deste-arkaya). */
const ARKAYA_MS = 560;

const DEGISIM_ZEMINI: Record<DegisimYonu, string> = {
  artis: "bg-success-subtle",
  dusus: "bg-destructive-subtle",
  degismedi: "bg-muted",
};

/**
 * Kritik ekiplerin kart destesi (deneme/ui-ux). Kartlar üst üste durur;
 * öndeki kart lacivert, arkadakiler beyaz ve gölgeli, üst kenarları görünür.
 * Öndeki karta dokununca (bağlantılar hariç) ya da "Sonraki"ye basınca kart
 * aşağı kayıp destenin arkasına geçer, sıradaki öne gelir ve laciverte döner.
 * Bütün kartlar dönüp ilk karta gelince "Başa döndü" işareti çıkar.
 */
export function UyariDestesi({
  kartlar,
  ilerlemeAdresi,
}: {
  kartlar: DesteKarti[];
  /** Program İlerlemesi ekranının adresi. */
  ilerlemeAdresi: string;
}) {
  const n = kartlar.length;
  const [aktif, setAktif] = useState(0);
  const [ayrilan, setAyrilan] = useState<number | null>(null);
  const [basta, setBasta] = useState(false);
  const zamanlayici = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const z = zamanlayici.current;
    return () => z.forEach(clearTimeout);
  }, []);

  if (n === 0) return null;

  function ilerle() {
    if (n < 2 || ayrilan !== null) return;
    const sonraki = (aktif + 1) % n;
    setAyrilan(aktif);
    setAktif(sonraki);
    zamanlayici.current.push(setTimeout(() => setAyrilan(null), ARKAYA_MS));
    if (sonraki === 0) {
      setBasta(true);
      zamanlayici.current.push(setTimeout(() => setBasta(false), 2200));
    } else {
      setBasta(false);
    }
  }

  function karttaTik(e: MouseEvent<HTMLElement>, onde: boolean) {
    if (!onde) return;
    if ((e.target as Element).closest("a, button")) return;
    ilerle();
  }

  return (
    <section
      aria-label="Kritik ekipler"
      className="flex min-w-0 flex-col gap-3"
    >
      <h2 className="sr-only">Kritik ekipler</h2>
      <div
        className="grid flex-1"
        style={{ paddingTop: `${Math.min(n - 1, ARKADA) * KAYMA_PX}px` }}
      >
        {kartlar.map((k, i) => {
          const derinlik = (i - aktif + n) % n;
          const onde = derinlik === 0;
          const gorunur = derinlik <= ARKADA;
          const gidiyor = ayrilan === i;
          return (
            <article
              key={k.anahtar}
              aria-hidden={!onde}
              inert={!onde}
              onClick={(e) => karttaTik(e, onde)}
              style={{
                transform: `translateY(${-derinlik * KAYMA_PX}px) scale(${1 - derinlik * KUCULME})`,
                zIndex: n - derinlik,
                opacity: gorunur ? 1 : 0,
              }}
              className={`col-start-1 row-start-1 flex origin-top flex-col gap-3 rounded-md p-4 transition-[transform,opacity,background-color,color,box-shadow] duration-500 ease-out motion-reduce:transition-none ${
                onde
                  ? "cursor-pointer bg-siyah yuzey-siyah shadow-lg"
                  : "border border-border bg-card text-foreground shadow-md"
              } ${gidiyor ? "motion-safe:animate-deste-arkaya" : ""}`}
            >
              <header className="flex items-start justify-between gap-2">
                <h3 className="font-heading text-heading-sm text-foreground">
                  {k.baslik}
                </h3>
                <span className="shrink-0 bg-muted px-2.5 py-0.5 text-label text-foreground nokta-destructive">
                  {k.etiket}
                </span>
              </header>
              {k.devam && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-body-sm text-muted-foreground">
                    Ortalama devam
                  </span>
                  <span className="flex flex-wrap items-baseline gap-2">
                    <span className="font-heading text-heading-lg text-foreground tabular-nums">
                      {k.devam.oranMetni}
                    </span>
                    {k.devam.degisim && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-body-sm text-foreground ${
                          onde
                            ? "bg-muted"
                            : DEGISIM_ZEMINI[k.devam.degisim.yon]
                        }`}
                      >
                        {k.devam.degisim.ikon && (
                          <span aria-hidden="true">{k.devam.degisim.ikon}</span>
                        )}
                        <span className="tabular-nums">
                          {k.devam.degisim.metin}
                        </span>
                      </span>
                    )}
                  </span>
                </div>
              )}
              <p className="text-body-sm text-muted-foreground">
                {k.nedenler.join(" · ")}
              </p>
              <div className="mt-auto grid grid-cols-2 gap-2">
                <Link
                  href={ilerlemeAdresi}
                  prefetch={false}
                  className="inline-flex h-9 items-center justify-center border border-border px-3 text-body-sm font-medium text-foreground transition-colors duration-200 ease-out hover:bg-muted motion-reduce:transition-none"
                >
                  Program İlerlemesi
                </Link>
                <Link
                  href={k.adres}
                  prefetch={false}
                  className="inline-flex h-9 items-center justify-center bg-primary px-3 text-body-sm font-medium text-primary-foreground transition-colors duration-200 ease-out hover:bg-primary-hover motion-reduce:transition-none"
                >
                  {k.adresAdi}
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {n > 1 && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ol aria-hidden="true" className="flex gap-1">
              {kartlar.map((k, i) => (
                <li
                  key={k.anahtar}
                  className={`h-1.5 transition-[width,background-color] duration-300 ease-out motion-reduce:transition-none ${
                    i === aktif ? "w-5 bg-brand" : "w-1.5 bg-border"
                  }`}
                />
              ))}
            </ol>
            <span
              aria-live="polite"
              className="text-label text-muted-foreground tabular-nums"
            >
              {aktif + 1} / {n}
            </span>
            {basta && (
              <span className="inline-flex items-center gap-1 bg-muted px-2 py-0.5 text-label font-semibold text-foreground motion-safe:animate-belir">
                <span aria-hidden="true">↺</span> Başa döndü
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={ilerle}
            className="inline-flex h-8 items-center gap-1.5 border border-border bg-card px-3 text-body-sm font-medium text-foreground transition-colors duration-200 ease-out hover:bg-muted motion-reduce:transition-none"
          >
            Sonraki
            <Ikon ad="ok" className="size-3.5" />
          </button>
        </div>
      )}
    </section>
  );
}
