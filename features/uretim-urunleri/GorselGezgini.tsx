"use client";

import Image from "next/image";
import { useState } from "react";

// Ürün görselleri arasında geçiş (E4-T09): önce kapak, sonra galeri. Alttaki
// noktalar kaçıncı görselin gösterildiğini belirtir. Görsel yoksa ya da
// yüklenemezse yerinde ürün adının yazdığı boş alan görünür (TL, 18 Aralık);
// sayfa çalışmaya devam eder. Bağlantılar süreli ve zaten Marketplace'te
// küçültülmüş olduğu için Next'in görsel iyileştirmesinden geçirilmez.

const YUKSEKLIK = { kart: "h-40", buyuk: "h-72" } as const;

const OK_DUGMESI =
  "absolute top-1/2 z-10 inline-flex size-9 -translate-y-1/2 items-center justify-center border border-border bg-card text-heading-md text-foreground shadow-card transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";

function BosGorsel({ ad }: { ad: string }) {
  return (
    <div className="flex h-full items-center justify-center bg-muted p-4">
      <span className="line-clamp-2 text-center font-heading text-heading-sm text-muted-foreground">
        {ad}
      </span>
    </div>
  );
}

export function GorselGezgini({
  ad,
  gorseller,
  boy = "kart",
}: {
  ad: string;
  gorseller: readonly string[];
  boy?: keyof typeof YUKSEKLIK;
}) {
  const [sira, setSira] = useState(0);
  const [bozuk, setBozuk] = useState<ReadonlySet<number>>(new Set());
  const n = gorseller.length;
  const adres = gorseller[sira];

  return (
    <div
      role="group"
      aria-roledescription="görsel gezgini"
      aria-label={`${ad} görselleri`}
      className={`relative overflow-hidden bg-muted ${YUKSEKLIK[boy]}`}
    >
      {adres === undefined || bozuk.has(sira) ? (
        <BosGorsel ad={ad} />
      ) : (
        <Image
          key={adres}
          src={adres}
          alt={`${ad}, ${sira + 1}. görsel`}
          fill
          unoptimized
          sizes={boy === "kart" ? "(min-width: 1024px) 33vw, 100vw" : "100vw"}
          className="object-cover motion-safe:animate-belir"
          onError={() => setBozuk(new Set(bozuk).add(sira))}
        />
      )}
      {n > 1 && (
        <>
          <span
            aria-hidden="true"
            className="absolute start-2 top-2 z-10 bg-secili/75 px-2.5 py-0.5 text-body-sm font-medium text-secili-yazi tabular-nums"
          >
            {sira + 1} / {n}
          </span>
          <button
            type="button"
            aria-label="Önceki görsel"
            onClick={() => setSira((sira - 1 + n) % n)}
            className={`${OK_DUGMESI} start-2`}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            aria-label="Sonraki görsel"
            onClick={() => setSira((sira + 1) % n)}
            className={`${OK_DUGMESI} end-2`}
          >
            <span aria-hidden="true">›</span>
          </button>
          <div className="absolute inset-x-0 bottom-1 z-10 flex justify-center">
            {gorseller.map((g, i) => (
              <button
                key={g}
                type="button"
                aria-label={`${i + 1}. görsel`}
                aria-current={i === sira ? "true" : undefined}
                onClick={() => setSira(i)}
                className="flex size-6 items-center justify-center"
              >
                <span
                  className={`block size-2 rounded-full border border-border ${
                    i === sira ? "bg-secili" : "bg-card"
                  }`}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
