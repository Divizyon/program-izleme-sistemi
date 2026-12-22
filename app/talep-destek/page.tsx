import type { Metadata } from "next";
import { Suspense } from "react";

import { TalepDestekEkrani } from "@/features/talep-destek/TalepDestekEkrani";
import { TalepDestekIskeleti } from "@/features/talep-destek/TalepDestekIskeleti";

export const metadata: Metadata = {
  title: "Talep ve Destek · Program İzleme Sistemi",
};

// Talep ve Destek · sade (tuval, 21 Aralık); veri istek anında okunur.
export default function Page() {
  return (
    <Suspense fallback={<TalepDestekIskeleti />}>
      <TalepDestekEkrani />
    </Suspense>
  );
}
