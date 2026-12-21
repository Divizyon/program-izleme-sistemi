"use client";

import { useActionState } from "react";

import { girisYap } from "./actions";

// Giriş · Damla: marka sarısı düğme (iki modda aynı; sahne hep koyu).
const DUGME =
  "mt-1 inline-flex h-12 rounded-giris-dugme items-center justify-center gap-2 bg-brand px-4 text-body-md font-medium text-btn-text shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-btn-hover disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none";

// Giriş ekranı istisnası (DESIGN_RULES §7): yumuşak köşe, ince kenarlık,
// odakta marka kenarlığı + genel odak halkası (§9).
const ALAN =
  "rounded-giris border border-border bg-card px-4 py-3 text-body-md text-foreground transition-[border-color] duration-200 ease-out focus-visible:border-brand motion-reduce:transition-none";

export function GirisFormu({ sonra }: { sonra: string }) {
  const [sonuc, gonder, gonderiliyor] = useActionState(girisYap, null);

  return (
    <form action={gonder} className="flex flex-col gap-4">
      <input type="hidden" name="sonra" value={sonra} />
      <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
        E-posta
        <input
          type="email"
          name="eposta"
          autoComplete="username"
          required
          className={ALAN}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
        Parola
        <input
          type="password"
          name="parola"
          autoComplete="current-password"
          required
          className={ALAN}
        />
      </label>
      {sonuc && (
        <p
          role="alert"
          className="text-body-md text-foreground nokta-destructive"
        >
          {sonuc.hata}
        </p>
      )}
      <button type="submit" disabled={gonderiliyor} className={DUGME}>
        {gonderiliyor ? "Giriş yapılıyor…" : "Devam et →"}
      </button>
    </form>
  );
}
