import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { DirektorlukOzetiEkrani } from "@/features/direktorluk-ozeti/DirektorlukOzetiEkrani";

export const metadata: Metadata = {
  title: "Direktörlük özeti · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={<EkranIskeleti tur="ozet" />}>
      <DirektorlukOzetiEkrani />
    </Suspense>
  );
}
