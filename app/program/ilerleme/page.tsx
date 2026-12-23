import type { Metadata } from "next";
import { Suspense } from "react";

import { IskeletDuzeni } from "@/components/EkranIskeleti";

import { SprintIlerlemesiEkrani } from "@/features/sprint-ilerlemesi/SprintIlerlemesiEkrani";

const DUZEN: React.ComponentProps<typeof IskeletDuzeni>["gruplar"] = [
  [{ kutular: [73] }],
  [{ kutular: [92, 92, 92, 92], izgara: "sm:grid-cols-2 lg:grid-cols-4" }],
  [
    { kutular: [334, 334, 334, 334], izgara: "lg:grid-cols-2" },
    { kutular: [290, 290], izgara: "lg:grid-cols-2" },
  ],
];

export const metadata: Metadata = {
  title: "Program İlerlemesi · Program İzleme Sistemi",
};

// Sprint ilerlemesi V1 (tuval, 19 Aralık); veri istek anında okunur.
export default function Page() {
  return (
    <Suspense fallback={<IskeletDuzeni gruplar={DUZEN} />}>
      <SprintIlerlemesiEkrani />
    </Suspense>
  );
}
