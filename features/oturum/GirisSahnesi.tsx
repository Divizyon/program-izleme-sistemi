"use client";

import { useEffect, useRef, useState } from "react";

import { GirisArkaplani } from "./GirisArkaplani";
import { GirisFormu, type AlanGecisi } from "./GirisFormu";

// Giriş · Damla (tuval): ilk ekran başlık + "Giriş yap"; düğmeye basılınca
// başlık yumuşakça kaybolur, form aynı yerde alan alan belirir; "Geri" tersini
// yapar. Arka plandaki damla değişmez. Gizli bölüm inert (odaklanmaz, ekran
// okuyucuda yok). prefers-reduced-motion'da geçiş yok, doğrudan değişir.

/** Formun öğe sayısı: başlık, e-posta, parola, düğme, Geri. */
const FORM_OGE = 5;
const ARALIK = 60;
const GECIS =
  "transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none";
const gorunur = (acik: boolean) =>
  acik ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2";

const KELIMELER = [
  ["Programın", false],
  ["tüm verisi", true],
  ["tek", false],
  ["ekranda.", false],
] as const;

export function GirisSahnesi({ sonra }: { sonra: string }) {
  const [form, setForm] = useState(false);
  const formKutusu = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLButtonElement>(null);
  const ilk = useRef(true);

  // Açılırken başlık önce kaybolur, alanlar yukarıdan aşağı sırayla gelir;
  // kapanırken alanlar aşağıdan yukarı gider, sonra başlık döner.
  const formGecisi: AlanGecisi = (i) => ({
    className: `${GECIS} ${gorunur(form)}`,
    style: {
      transitionDelay: `${form ? 150 + i * ARALIK : (FORM_OGE - 1 - i) * ARALIK}ms`,
    },
  });
  const heroGecisi = {
    className: `${GECIS} ${gorunur(!form)}`,
    style: { transitionDelay: form ? "0ms" : `${FORM_OGE * ARALIK}ms` },
  };

  useEffect(() => {
    if (ilk.current) {
      ilk.current = false;
      return;
    }
    // Odak forma (e-posta) ya da geri dönünce düğmeye geçer.
    if (form)
      formKutusu.current
        ?.querySelector<HTMLInputElement>("input[type=email]")
        ?.focus();
    else cta.current?.focus();
  }, [form]);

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

      <div className="relative z-10 grid w-full place-items-center">
        <div
          inert={form}
          className={`col-start-1 row-start-1 flex w-full flex-col items-center gap-10 px-6 text-center ${heroGecisi.className}`}
          style={heroGecisi.style}
        >
          <h1 className="font-heading text-heading-lg leading-tight font-light text-foreground">
            {KELIMELER.map(([k, kutu], i) => (
              <span key={k}>
                <span
                  className={`inline-block motion-safe:animate-belir ${kutu ? "border-2 border-brand px-2" : ""}`}
                  style={{ animationDelay: `${600 + i * 220}ms` }}
                >
                  {k}
                </span>
                {i === 1 ? <br /> : " "}
              </span>
            ))}
          </h1>
          <button
            ref={cta}
            type="button"
            onClick={() => setForm(true)}
            className="inline-flex items-center gap-2.5 bg-brand px-6 py-3 font-heading text-body-md font-medium text-btn-text shadow-card transition-transform duration-300 hover:-translate-y-px motion-safe:animate-belir motion-reduce:transition-none"
            style={{ animationDelay: "1500ms" }}
          >
            Giriş yap <span aria-hidden="true">→</span>
          </button>
        </div>
        <div
          ref={formKutusu}
          inert={!form}
          className="col-start-1 row-start-1 flex w-full max-w-sm flex-col gap-4 px-6"
        >
          <h2
            className={`text-center font-heading text-heading-lg font-light text-foreground ${formGecisi(0).className}`}
            style={formGecisi(0).style}
          >
            Direktör girişi
          </h2>
          <GirisFormu sonra={sonra} gecis={formGecisi} />
          <button
            type="button"
            onClick={() => setForm(false)}
            className={`mx-auto font-mono text-body-sm text-muted-foreground hover:text-foreground ${formGecisi(4).className}`}
            style={formGecisi(4).style}
          >
            ← Geri
          </button>
        </div>
      </div>
    </>
  );
}
