"use client";

import { useActionState } from "react";

import { girisYap } from "./actions";
import { DUGME_BIRINCIL } from "@/components/gorunum";

const ALAN =
  "border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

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
        <p
          role="alert"
          className="text-body-md text-foreground nokta-destructive"
        >
          {sonuc.hata}
        </p>
      )}
      <button type="submit" disabled={gonderiliyor} className={DUGME_BIRINCIL}>
        {gonderiliyor ? "Giriş yapılıyor…" : "Giriş yap"}
      </button>
    </form>
  );
}
