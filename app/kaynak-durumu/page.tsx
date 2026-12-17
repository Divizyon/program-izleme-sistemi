import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { KaynakDurumuEkrani } from "@/features/kaynak-durumu/KaynakDurumuEkrani";

export const metadata: Metadata = {
  title: "Kaynak durumu · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={<EkranIskeleti tur="tablo" />}>
      <KaynakDurumuEkrani />
    </Suspense>
  );
}
