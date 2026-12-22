import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";
import { UyariAyarlariEkrani } from "@/features/uyarilar/UyariAyarlariEkrani";

export const metadata: Metadata = {
  title: "Uyarı Ayarları · Program İzleme Sistemi",
};

// Oturuma bağlı; istek anında, Suspense içinde çizilir.
export default function Page() {
  return (
    <Suspense fallback={<EkranIskeleti tur="tablo" />}>
      <UyariAyarlariEkrani />
    </Suspense>
  );
}
