import type { Metadata } from "next";
import { Suspense } from "react";

import { CsvYuklemeEkrani } from "@/features/katilim-csv/CsvYuklemeEkrani";

export const metadata: Metadata = {
  title: "CSV ile katılım yükleme · Program İzleme Sistemi",
};

// Ekran oturuma bağlı; istek anında Suspense içinde çizilir.
export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <CsvYuklemeEkrani />
    </Suspense>
  );
}
