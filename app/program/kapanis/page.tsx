import type { Metadata } from "next";
import { Suspense } from "react";

import { IskeletDuzeni } from "@/components/EkranIskeleti";

import { SprintSonucuEkrani } from "@/features/sprint-sonucu/SprintSonucuEkrani";

const DUZEN: React.ComponentProps<typeof IskeletDuzeni>["gruplar"] = [
  [{ kutular: [92, 92, 92, 92], izgara: "sm:grid-cols-2 lg:grid-cols-4" }],
  [{ kutular: [364] }, { kutular: [350] }, { kutular: [698] }],
];

export const metadata: Metadata = {
  title: "Program Sonucu · Program İzleme Sistemi",
};

// Sprint sonucu V1 (tuval, 19 Aralık); veri istek anında okunur.
export default function Page() {
  return (
    <Suspense fallback={<IskeletDuzeni gruplar={DUZEN} />}>
      <SprintSonucuEkrani />
    </Suspense>
  );
}
