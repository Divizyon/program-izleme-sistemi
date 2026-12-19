import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { KatilimciTumListesiEkrani } from "@/features/katilimci-tum-listesi/KatilimciTumListesiEkrani";

export const metadata: Metadata = {
  title: "Katılımcı listesi · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={<EkranIskeleti tur="tablo" />}>
      <KatilimciTumListesiEkrani />
    </Suspense>
  );
}
