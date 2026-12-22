"use client";

import { useState, type ReactNode } from "react";

/** Dosyayı öne alır; ötekiler sırasını korur (öndeki hemen arkaya geçer). */
export function oneAl<K>(sira: readonly K[], kod: K): K[] {
  return [kod, ...sira.filter((k) => k !== kod)];
}

/** Sıradaki dosya öne gelir, öndeki en arkaya geçer. */
export function siradaki<K>([on, ...arka]: readonly K[]): K[] {
  return [...arka, on];
}

/** Kartın içindeki kendi işi olan öğeler; bunlara basınca dosya değişmez. */
const ETKILESIMLI = "button, a, input, select, textarea, label, summary";

/**
 * Üst üste duran dosyalar (PO tasarımı, 22 Aralık · z8r3feekvg): öndeki dosya
 * tam görünür, arkadakiler üstten daralarak uzar ve adlarıyla okunur.
 * Arkadaki dosyaya basınca o öne gelir, öndeki hemen arkasına geçer. Öndeki
 * kartın kendisine basınca sıradaki gelir (PO, 22 Aralık); kartın içindeki
 * düğmeler kendi işini yapar. Klavyeyle arkadaki dosyanın düğmesi kullanılır.
 */
export function DosyaYigini<K extends string>({
  etiket,
  dosyalar,
  degisince,
  children,
}: {
  /** Ekran okuyucu için yığının adı. */
  etiket: string;
  dosyalar: readonly { kod: K; ad: string }[];
  degisince?: () => void;
  /** Öndeki dosyanın kutusu. */
  children: (kod: K) => ReactNode;
}) {
  const [sira, setSira] = useState(() => dosyalar.map((d) => d.kod));
  const [on, ...arka] = sira;
  const degistir = (yeni: K[]) => {
    setSira(yeni);
    degisince?.();
  };

  return (
    <div
      role="group"
      aria-label={etiket}
      className="flex min-w-0 flex-1 flex-col"
    >
      {arka
        .map((kod, i) => ({ kod, enArkada: i === arka.length - 1 }))
        .reverse()
        .map(({ kod, enArkada }) => (
          <button
            key={kod}
            type="button"
            onClick={() => degistir(oneAl(sira, kod))}
            className={`kart relative -mb-2 flex h-10 min-w-0 items-start border border-border bg-muted pt-1.5 text-label font-semibold text-muted-foreground transition-colors duration-200 hover:text-foreground motion-reduce:transition-none ${
              enArkada ? "mx-6 px-4" : "mx-3 px-5"
            }`}
          >
            <span className="truncate">
              {dosyalar.find((d) => d.kod === kod)?.ad}
            </span>
          </button>
        ))}
      <div
        key={on}
        onClick={(e) => {
          if ((e.target as Element).closest(ETKILESIMLI)) return;
          // Yazı seçerken kart değişmesin.
          if (window.getSelection()?.isCollapsed === false) return;
          degistir(siradaki(sira));
        }}
        className="relative flex min-w-0 flex-1 cursor-pointer flex-col"
      >
        {children(on)}
      </div>
    </div>
  );
}
