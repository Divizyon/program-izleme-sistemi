import type { Metadata } from "next";
import { Suspense } from "react";

import { DirektorlukOzetiEkrani } from "@/features/direktorluk-ozeti/DirektorlukOzetiEkrani";
import { DirektorlukOzetiIskeleti } from "@/features/direktorluk-ozeti/DirektorlukOzetiIskeleti";

export const metadata: Metadata = {
  title: "Direktörlük Özeti · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={<DirektorlukOzetiIskeleti />}>
      <DirektorlukOzetiEkrani />
    </Suspense>
  );
}
