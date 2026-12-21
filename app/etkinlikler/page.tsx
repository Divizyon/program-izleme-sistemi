import type { Metadata } from "next";
import { Suspense } from "react";

import { EtkinliklerEkrani } from "@/features/etkinlikler/EtkinliklerEkrani";
import { EtkinliklerIskeleti } from "@/features/etkinlikler/EtkinliklerIskeleti";

export const metadata: Metadata = {
  title: "Etkinlikler · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={<EtkinliklerIskeleti />}>
      <EtkinliklerEkrani />
    </Suspense>
  );
}
