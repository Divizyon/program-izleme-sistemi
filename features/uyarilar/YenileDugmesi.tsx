"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Ikon } from "@/components/Ikon";

// Ortak yenileme düğmesinin görünümü (components/OrtakYenileme.tsx, 1.3):
// ikincil hap düğme, ikon fare üstündeyken yarım tur, yenilenirken sürekli döner.
const DUGME_SINIFI =
  "group/yenile inline-flex h-9 items-center justify-center gap-2 rounded-full border border-border bg-card ps-3 pe-4 text-body-sm font-medium text-foreground transition-[background-color,translate,box-shadow] duration-200 ease-out hover:-translate-y-px hover:bg-muted hover:shadow-card active:translate-y-0 disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none";

/**
 * "Yenile" (E7-T04): sayfayı sunucudan yeniden ister. Sunucu ekranı her
 * çizimde E7-T01'in hesaplamasını çalıştırır; yeni ve kapanan uyarılar ile
 * son hesaplamanın zamanı böylece güncellenir. Süzme adreste kaldığı için
 * korunur.
 */
export function YenileDugmesi() {
  const router = useRouter();
  const [yenileniyor, baslat] = useTransition();
  return (
    <button
      type="button"
      onClick={() => baslat(() => router.refresh())}
      disabled={yenileniyor}
      aria-busy={yenileniyor}
      className={DUGME_SINIFI}
    >
      <span
        className={`text-muted-foreground transition-transform duration-500 ease-out group-hover/yenile:rotate-180 motion-reduce:transition-none ${
          yenileniyor ? "motion-safe:animate-spin" : ""
        }`}
      >
        <Ikon ad="yenile" />
      </span>
      {yenileniyor ? "Hesaplanıyor…" : "Yenile"}
    </button>
  );
}
