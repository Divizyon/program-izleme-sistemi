import type { Metadata } from "next";
import { Suspense } from "react";

import { ProgramTaslagiEkrani } from "@/features/program-taslagi/ProgramTaslagiEkrani";

export const metadata: Metadata = {
  title: "Yeni Medya Programı · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense fallback={null}>
      <ProgramTaslagiEkrani ekran="yeni_medya_programi" />
    </Suspense>
  );
}
