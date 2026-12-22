import type { ReactNode } from "react";

// Programın özeti kutularının ortak parçaları.

export const KUTU_BASLIGI = "text-body-sm font-semibold text-foreground";

export function Kutu({ children }: { children: ReactNode }) {
  return (
    <div className="ic-kutu flex min-w-0 flex-col gap-3 rounded-md border border-border p-3">
      {children}
    </div>
  );
}

export function Bos({ hata }: { hata: boolean }) {
  return (
    <p className="text-body-md text-muted-foreground">
      {hata ? "Veri alınamadı." : "Veri yok"}
    </p>
  );
}
