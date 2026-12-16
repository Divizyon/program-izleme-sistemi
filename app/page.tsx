import { Suspense } from "react";

import { PanelAnaSayfasi } from "@/features/oturum/PanelAnaSayfasi";

import { AnaSayfaPanosu } from "./_ana-sayfa/AnaSayfaPanosu";
import { SprintRozeti } from "./_ana-sayfa/SprintRozeti";

// Panel oturuma bağlı; istek anında Suspense içinde çizilir. Pano yalnızca
// rol kontrolünden geçen hesaba çizilir; her kart kendi Suspense'inde.
export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <PanelAnaSayfasi
        baslikSag={
          <Suspense fallback={null}>
            <SprintRozeti />
          </Suspense>
        }
      >
        <AnaSayfaPanosu />
      </PanelAnaSayfasi>
    </Suspense>
  );
}
