import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { EkipKarsilastirmaEkrani } from "@/features/ekip-haftalik-karsilastirma/EkipKarsilastirmaEkrani";

export const metadata: Metadata = {
  title: "Ekiplerin Haftalık Devamı · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={<EkranIskeleti tur="tablo" />}>
      <EkipKarsilastirmaEkrani />
    </Suspense>
  );
}
