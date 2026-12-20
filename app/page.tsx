import type { Metadata } from "next";
import { Suspense } from "react";

import { IskeletSayfasi } from "@/components/EkranIskeleti";

import { PanelAnaSayfasi } from "@/features/oturum/PanelAnaSayfasi";

import {
  AnaSayfaPanosu,
  AnaSayfaPanosuIskeleti,
} from "./_ana-sayfa/AnaSayfaPanosu";

export const metadata: Metadata = {
  title: "Direktörlük Özeti · Program İzleme Sistemi",
};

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
      <PanelAnaSayfasi>
        <AnaSayfaPanosu />
      </PanelAnaSayfasi>
    </Suspense>
  );
}
