"use client";

import { useActionState, type CSSProperties } from "react";

import { girisYap } from "./actions";

// Giriş · Damla: marka sarısı düğme (iki modda aynı; sahne hep koyu).
const DUGME =
  "inline-flex h-11 items-center justify-center gap-2 bg-brand px-4 text-body-md font-medium text-btn-text shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-btn-hover disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none";

const ALAN =
  "border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

/** Alan başına geçiş (sıra numarasıyla); verilmezse geçiş yok. */
export type AlanGecisi = (sira: number) => {
  className: string;
  style: CSSProperties;
};

const GECISSIZ: AlanGecisi = () => ({ className: "", style: {} });

export function GirisFormu({
  sonra,
  gecis = GECISSIZ,
}: {
  sonra: string;
  gecis?: AlanGecisi;
}) {
  const [sonuc, gonder, gonderiliyor] = useActionState(girisYap, null);
  const [g1, g2, g3] = [gecis(1), gecis(2), gecis(3)];

  return (
    <form action={gonder} className="flex flex-col gap-4">
      <input type="hidden" name="sonra" value={sonra} />
      <label
        className={`flex flex-col gap-1 text-label text-muted-foreground ${g1.className}`}
        style={g1.style}
      >
        E-posta
        <input
          type="email"
          name="eposta"
          autoComplete="username"
          required
          className={ALAN}
        />
      </label>
      <label
        className={`flex flex-col gap-1 text-label text-muted-foreground ${g2.className}`}
        style={g2.style}
      >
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
      <button
        type="submit"
        disabled={gonderiliyor}
        className={`${DUGME} ${g3.className}`}
        style={g3.style}
      >
        {gonderiliyor ? "Giriş yapılıyor…" : "Devam et →"}
      </button>
    </form>
  );
}
