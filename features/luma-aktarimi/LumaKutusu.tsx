import type { ReactNode } from "react";

/**
 * "İçe aktar · Luma kayıtları (CSV)" kutusu: form ve Etkinlikler ekranının
 * yükleme iskeleti aynı kabuğu kullanır. Her zaman açık (deneme/ui-ux,
 * 16 Aralık): katlanmaz.
 */
export function LumaKutusu({ children }: { children: ReactNode }) {
  return (
    <section
      aria-label="Luma kayıtlarını içe aktar"
      className="flex h-full w-full flex-col gap-3 rounded-md border border-border bg-card p-5 shadow-card"
    >
      {/* tasarim-kurallari-yoksay: İçe aktar kutusunun büyük başlığı (istisna, DESIGN_RULES §13). */}
      <h2 className="flex items-center gap-2 font-heading text-heading-lg text-foreground before:h-6 before:w-1 before:bg-baslik-cizgi">
        İçe aktar · Luma kayıtları (CSV)
      </h2>
      {children}
    </section>
  );
}
