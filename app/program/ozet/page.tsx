import type { Metadata } from "next";
import { Suspense } from "react";

import { PlanOzetiEkrani } from "@/features/plan-ozeti/PlanOzetiEkrani";

export const metadata: Metadata = {
  title: "Plan ve gerçekleşme · Program İzleme Sistemi",
};

// Açılan liste adresten (?liste=) okunduğu için sayfa isteğe göre oluşur;
// Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/ozet">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-body-md text-muted-foreground">Yükleniyor…</p>
        </main>
      }
    >
      <Ozet searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Ozet({
  searchParams,
}: Pick<PageProps<"/program/ozet">, "searchParams">) {
  const { liste, tarih, geri } = await searchParams;
  return <PlanOzetiEkrani liste={liste} tarih={tarih} geri={geri} />;
}
