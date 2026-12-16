import type { ReactNode } from "react";

import { Ikon } from "@/components/Ikon";
import { DUGME_BIRINCIL } from "@/components/gorunum";

/**
 * Açılır filtre kutusunun (AcilirFiltre) en altındaki satır: solda isteğe
 * bağlı "Filtreleri Sıfırla", sağda formu gönderen "Göster" (deneme/ui-ux,
 * ortak filtre kavramı). Göster'e basınca AcilirFiltre kendiliğinden kapanır.
 */
export function GosterSatiri({ sifirla }: { sifirla?: ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-border px-1 pt-2">
      {sifirla}
      <button type="submit" className={`${DUGME_BIRINCIL} group/goster`}>
        Göster
        <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
          <Ikon ad="ok" />
        </span>
      </button>
    </div>
  );
}
