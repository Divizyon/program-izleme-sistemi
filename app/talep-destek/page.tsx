import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { TalepDestekEkrani } from "@/features/talep-destek/TalepDestekEkrani";

export const metadata: Metadata = {
  title: "Talep ve Destek · Program İzleme Sistemi",
};

// Talep ve Destek V2 (tuval, 20 Aralık); veri istek anında okunur.
export default function Page() {
  return (
    <Suspense fallback={<EkranIskeleti tur="ozet" />}>
      <TalepDestekEkrani />
    </Suspense>
  );
}
