import { Suspense } from "react";

import { PanelAnaSayfasi } from "@/features/oturum/PanelAnaSayfasi";

// Panel oturuma bağlı; istek anında Suspense içinde çizilir.
export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <PanelAnaSayfasi />
    </Suspense>
  );
}
