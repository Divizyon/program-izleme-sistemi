"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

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
      className="inline-flex h-8 items-center justify-center rounded-sm bg-muted px-3 text-body-sm font-medium text-foreground hover:bg-muted-hover disabled:opacity-60"
    >
      {yenileniyor ? "Hesaplanıyor…" : "Yenile"}
    </button>
  );
}
