import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { EsikEkrani } from "@/features/yetkinlik-esigi/EsikEkrani";

export const metadata: Metadata = {
  title: "İlerleme Yok Eşikleri · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={<EkranIskeleti tur="form" />}>
      <EsikEkrani />
    </Suspense>
  );
}
