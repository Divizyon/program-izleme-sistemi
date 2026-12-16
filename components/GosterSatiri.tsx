import type { ReactNode } from "react";

import { Ikon } from "@/components/Ikon";

/**
 * Açılır filtre kutusunun (AcilirFiltre) en altındaki satır: solda isteğe
 * bağlı "Filtreleri Sıfırla", sağda formu gönderen "Göster" (deneme/ui-ux,
 * ortak filtre kavramı). Göster'e basınca AcilirFiltre kendiliğinden kapanır.
 */
export function GosterSatiri({ sifirla }: { sifirla?: ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-border px-1 pt-2">
      {sifirla}
      <button
        type="submit"
        className="group/goster inline-flex h-9 items-center justify-center gap-2 bg-brand ps-4 pe-3.5 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 motion-reduce:transition-none"
      >
        Göster
        <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
          <Ikon ad="ok" />
        </span>
      </button>
    </div>
  );
}
