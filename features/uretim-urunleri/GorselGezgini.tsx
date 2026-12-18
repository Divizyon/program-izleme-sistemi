"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

// Ürün görselleri arasında geçiş (E4-T09): önce kapak, sonra galeri; görseller
// yan yana bir şeritte kayar. Alttaki noktalar kaçıncı görselin gösterildiğini
// belirtir ve tıklanınca o görsele gider. Görsel yoksa ya da yüklenemezse
// yerinde ürün adının yazdığı boş alan görünür (TL, 18 Aralık); sayfa çalışmaya
// devam eder. Bağlantılar süreli ve zaten Marketplace'te küçültülmüş olduğu
// için Next'in görsel iyileştirmesinden geçirilmez.

const YUKSEKLIK = { kart: "h-44", buyuk: "h-72" } as const;
/** Kendiliğinden geçişte bir görselin ekranda kaldığı süre. */
const OTOMATIK_SURE_MS = 2600;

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
  oklar = true,
  otomatik = false,
  sira: disSira,
  siraDegisti,
}: {
  ad: string;
  gorseller: readonly string[];
  boy?: keyof typeof YUKSEKLIK;
  /** Önceki/sonraki düğmeleri; kapalıyken geçiş noktalarla yapılır. */
  oklar?: boolean;
  /** Görseller kendiliğinden kayar; üstüne gelince durur, hareketi azaltma tercihinde kapalı. */
  otomatik?: boolean;
  /** Dışarıdan yönetilen sıra (ör. küçük resimler); verilmezse kendi tutar. */
  sira?: number;
  siraDegisti?: (sira: number) => void;
}) {
  const [icSira, setIcSira] = useState(0);
  const [bozuk, setBozuk] = useState<ReadonlySet<number>>(new Set());
  const [durdu, setDurdu] = useState(false);
  const n = gorseller.length;
  const sira = Math.min(disSira ?? icSira, Math.max(n - 1, 0));
  const git = (i: number) => {
    const yeni = (i + n) % n;
    setIcSira(yeni);
    siraDegisti?.(yeni);
  };

  useEffect(() => {
    if (!otomatik || durdu || n < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const z = setInterval(
      () => setIcSira((s) => (s + 1) % n),
      OTOMATIK_SURE_MS,
    );
    return () => clearInterval(z);
  }, [otomatik, durdu, n]);

  return (
    <div
      role="group"
      aria-roledescription="görsel gezgini"
      aria-label={`${ad} görselleri`}
      onMouseEnter={() => setDurdu(true)}
      onMouseLeave={() => setDurdu(false)}
      className={`relative overflow-hidden bg-muted ${YUKSEKLIK[boy]}`}
    >
      {n === 0 ? (
        <BosGorsel ad={ad} />
      ) : (
        <div
          style={{ transform: `translateX(-${sira * 100}%)` }}
          className="flex h-full transition-transform duration-500 ease-in-out motion-reduce:transition-none"
        >
          {gorseller.map((adres, i) => (
            <div
              key={adres}
              aria-hidden={i !== sira}
              className="relative h-full w-full shrink-0"
            >
              {bozuk.has(i) ? (
                <BosGorsel ad={ad} />
              ) : (
                <Image
                  src={adres}
                  alt={`${ad}, ${i + 1}. görsel`}
                  fill
                  unoptimized
                  sizes={boy === "kart" ? "260px" : "100vw"}
                  className="object-cover"
                  onError={() => setBozuk(new Set(bozuk).add(i))}
                />
              )}
            </div>
          ))}
        </div>
      )}
      {n > 1 && (
        <>
          <span
            aria-hidden="true"
            className="vitrin-hap absolute start-2 top-2 z-10 bg-secili/75 px-2.5 py-0.5 text-body-sm font-medium text-secili-yazi tabular-nums"
          >
            {sira + 1} / {n}
          </span>
          {oklar && (
            <>
              <button
                type="button"
                aria-label="Önceki görsel"
                onClick={() => git(sira - 1)}
                className={`${OK_DUGMESI} start-2`}
              >
                <span aria-hidden="true">‹</span>
              </button>
              <button
                type="button"
                aria-label="Sonraki görsel"
                onClick={() => git(sira + 1)}
                className={`${OK_DUGMESI} end-2`}
              >
                <span aria-hidden="true">›</span>
              </button>
            </>
          )}
          <div className="absolute inset-x-0 bottom-1 z-10 flex justify-center">
            {gorseller.map((g, i) => (
              <button
                key={g}
                type="button"
                aria-label={`${i + 1}. görsel`}
                aria-current={i === sira ? "true" : undefined}
                onClick={() => git(i)}
                className="flex h-6 min-w-6 items-center justify-center px-0.5"
              >
                <span
                  className={`block h-2 rounded-md border border-border transition-[width] duration-300 motion-reduce:transition-none ${
                    i === sira ? "w-5.5 bg-secili" : "w-2 bg-card"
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
