"use client";

import Image from "next/image";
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
        <Image
          src="/divizyon-logo-gunduz.png"
          alt="Divizyon"
          width={112}
          height={28}
          priority
          className="logo-gunduz h-7 w-auto"
        />
        <Image
          src="/divizyon-logo-gece.png"
          alt="Divizyon"
          width={112}
          height={28}
          priority
          className="logo-gece h-7 w-auto"
        />
        <b className="font-medium text-foreground">/</b> Program İzleme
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
