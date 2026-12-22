import type { Metadata } from "next";
import { Suspense } from "react";

import { IskeletDuzeni } from "@/components/EkranIskeleti";

import { PlanOzetiEkrani } from "@/features/plan-ozeti/PlanOzetiEkrani";

const DUZEN: React.ComponentProps<typeof IskeletDuzeni>["gruplar"] = [
  [{ kutular: [36], duz: true }],
  [{ kutular: [63], duz: true }],
  [{ kutular: [62] }],
];

export const metadata: Metadata = {
  title: "Plan ve Gerçekleşme · Program İzleme Sistemi",
};

// Açılan liste adresten (?liste=) okunduğu için sayfa isteğe göre oluşur;
// Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/ozet">) {
  return (
    <Suspense fallback={<IskeletDuzeni gruplar={DUZEN} />}>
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
