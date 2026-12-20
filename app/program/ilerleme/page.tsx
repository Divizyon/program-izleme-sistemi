import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { SprintIlerlemesiEkrani } from "@/features/sprint-ilerlemesi/SprintIlerlemesiEkrani";

export const metadata: Metadata = {
  title: "Sprint İlerlemesi · Program İzleme Sistemi",
};

// Sprint ilerlemesi V1 (tuval, 19 Aralık); veri istek anında okunur.
export default function Page() {
  return (
    <Suspense fallback={<EkranIskeleti tur="ozet" />}>
      <SprintIlerlemesiEkrani />
    </Suspense>
  );
}
