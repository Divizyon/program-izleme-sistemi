import type { Metadata } from "next";
import { Suspense } from "react";

import { DirektorlukOzetiEkrani } from "@/features/direktorluk-ozeti/DirektorlukOzetiEkrani";

export const metadata: Metadata = {
  title: "Direktörlük özeti · Program İzleme Sistemi",
};

// Oturum çerezden okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <DirektorlukOzetiEkrani />
    </Suspense>
  );
}
