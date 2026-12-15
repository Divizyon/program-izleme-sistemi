"use client";

import type { CSSProperties, ReactNode } from "react";

import { Ikon } from "./Ikon";

/**
 * Açılır filtre listesinde onay kutulu satır (deneme/ui-ux; ekip seçimiyle
 * aynı görünüm). Onay kutusu görünmez ama odaklanabilir; işaretliyken yazı
 * kalınlaşır ve sağda turuncu tik belirir. Liste açılınca sırayla belirir
 * (`sira`, globals.css · liste-ogesi).
 */
export function SecimSatiri({
  checked,
  onChange,
  sira = 0,
  children,
}: {
  checked: boolean;
  onChange: () => void;
  /** Belirme sırası. */
  sira?: number;
  children: ReactNode;
}) {
  return (
    <label
      style={{ "--sira": sira } as CSSProperties}
      className="liste-ogesi flex h-9 cursor-pointer items-center gap-2 rounded-xl px-3 text-body-md text-foreground transition-colors duration-200 select-none hover:bg-muted has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none"
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <span className="invisible inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground peer-checked:visible">
        <Ikon ad="tik" className="size-3.5" />
      </span>
    </label>
  );
}

/** Açılır filtre listesinde bir bölümün başlığı. */
export const LISTE_BASLIGI =
  "px-3 pb-1 font-heading text-heading-sm text-foreground";
