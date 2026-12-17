import { Suspense } from "react";

import { IskeletSayfasi } from "@/components/EkranIskeleti";

import { PanelAnaSayfasi } from "@/features/oturum/PanelAnaSayfasi";

import {
  AnaSayfaPanosu,
  AnaSayfaPanosuIskeleti,
} from "./_ana-sayfa/AnaSayfaPanosu";
import { SprintRozeti } from "./_ana-sayfa/SprintRozeti";

// Panel oturuma bağlı; istek anında Suspense içinde çizilir. Pano yalnızca
// rol kontrolünden geçen hesaba çizilir; her kart kendi Suspense'inde.
export default function Home() {
  return (
    <Suspense
      fallback={
        <IskeletSayfasi>
          <AnaSayfaPanosuIskeleti />
        </IskeletSayfasi>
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
