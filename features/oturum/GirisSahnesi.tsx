"use client";

import { useEffect, useRef } from "react";

import { GirisArkaplani } from "./GirisArkaplani";
import { GirisFormu } from "./GirisFormu";

// Giriş · Damla, doğrudan form (tuval PI_MainD): damla üstte döner, form
// altında hemen görünür; odak sayfa açılınca e-postada. Belirme motion-safe.

export function GirisSahnesi({ sonra }: { sonra: string }) {
  const kutu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    kutu.current?.querySelector<HTMLInputElement>("input[type=email]")?.focus();
  }, []);

  return (
    <>
      <GirisArkaplani />
      <div className="absolute top-7 left-10 z-10 flex items-center gap-2 font-mono text-body-md tracking-wide text-foreground uppercase">
        <i
          aria-hidden="true"
          className="size-4 border-2 border-brand bg-brand"
        />
        Divizyon <b className="font-medium text-foreground">/</b> Program İzleme
      </div>
      <div
        ref={kutu}
        className="relative z-10 flex w-full max-w-sm flex-col gap-4 px-6 motion-safe:animate-belir"
      >
        <h1 className="text-center font-heading text-heading-lg font-light text-foreground">
          Direktör girişi
        </h1>
        <GirisFormu sonra={sonra} />
      </div>
    </>
  );
}
