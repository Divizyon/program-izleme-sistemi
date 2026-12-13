"use client";

import Form from "next/form";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { FILTRE_PARAMETRELERI } from "@/lib/ortak-filtre";

/**
 * Form yeniden kurulsun mu diye bakılan adres: sıralama hariç. Sıralama
 * tarayıcıda değişir (T-0.16); yarım doldurulmuş form bu yüzden sıfırlanmasın.
 */
export function formAnahtari(sorgu: Pick<URLSearchParams, "entries">): string {
  const P = FILTRE_PARAMETRELERI;
  return new URLSearchParams(
    [...sorgu.entries()].filter(([ad]) => ad !== P.sirala && ad !== P.yon),
  ).toString();
}

/**
 * Ekranların GET filtre formu (T-0.18). Düz <form method="get"> gibi alanları
 * adrese yazar, adresler ve sonuçlar aynıdır; ama gönderim tam sayfa
 * yüklemesi yapmaz: next/form aynı sayfaya istemci tarafında gider, yalnız
 * sunucu bileşeni (RSC) isteği gider, kabuk ve menü yeniden yüklenmez.
 * Kaydırma korunur (scroll={false}); ön yükleme yapılmaz, düz form da
 * yapmıyordu (T-0.19'un konusu).
 *
 * Sayfa artık baştan yüklenmediği için defaultValue'lu alanlar kendiliğinden
 * yenilenmez: ör. "Filtreleri Sıfırla" sonrası form eski seçimi gösterirdi.
 * Form, adres değişince yeniden kurulur (key); sıralama hariç.
 *
 * JavaScript kapalıyken düz GET formu olarak çalışır.
 */
export function FiltreFormu({
  children,
  className,
  role,
}: {
  children: ReactNode;
  className?: string;
  role?: "search";
}) {
  const sorgu = useSearchParams();
  return (
    <Form
      key={formAnahtari(sorgu)}
      action=""
      scroll={false}
      prefetch={false}
      className={className}
      role={role}
    >
      {children}
    </Form>
  );
}
