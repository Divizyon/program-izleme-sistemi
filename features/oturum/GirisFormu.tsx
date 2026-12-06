"use client";

import { useActionState } from "react";

import { girisYap } from "./actions";

const ALAN =
  "rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

export function GirisFormu({ sonra }: { sonra: string }) {
  const [sonuc, gonder, gonderiliyor] = useActionState(girisYap, null);

  return (
    <form action={gonder} className="flex flex-col gap-4">
      <input type="hidden" name="sonra" value={sonra} />
      <label className="flex flex-col gap-1 text-label text-muted-foreground">
        E-posta
        <input
          type="email"
          name="eposta"
          autoComplete="username"
          required
          className={ALAN}
        />
      </label>
      <label className="flex flex-col gap-1 text-label text-muted-foreground">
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
        <p role="alert" className="text-body-md text-destructive">
          {sonuc.hata}
        </p>
      )}
      <button
        type="submit"
        disabled={gonderiliyor}
        className="rounded-sm bg-primary px-4 py-2 text-body-md text-primary-foreground hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
      >
        {gonderiliyor ? "Giriş yapılıyor…" : "Giriş yap"}
      </button>
    </form>
  );
}
