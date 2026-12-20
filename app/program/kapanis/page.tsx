import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { SprintSonucuEkrani } from "@/features/sprint-sonucu/SprintSonucuEkrani";

export const metadata: Metadata = {
  title: "Sprint Sonucu · Program İzleme Sistemi",
};

// Sprint sonucu V1 (tuval, 19 Aralık); veri istek anında okunur.
export default function Page() {
  return (
    <Suspense fallback={<EkranIskeleti tur="ozet" />}>
      <SprintSonucuEkrani />
    </Suspense>
  );
}
