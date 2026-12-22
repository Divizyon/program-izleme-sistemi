import type { Metadata } from "next";
import { Suspense } from "react";

import { IskeletDuzeni } from "@/components/EkranIskeleti";

import { BaslangicPlaniEkrani } from "@/features/baslangic-plani/BaslangicPlaniEkrani";

const DUZEN: React.ComponentProps<typeof IskeletDuzeni>["gruplar"] = [
  [128, 128, 128, 128].map((y) => ({ kutular: [y] })),
  [{ kutular: [36], duz: true }],
  [{ kutular: [62] }],
  [{ kutular: [26], duz: true }],
];

export const metadata: Metadata = {
  title: "Yazılım planı · Program İzleme Sistemi",
};

// Sprint ve hafta adresten (?sprint=&hafta=) okunduğu için sayfa isteğe göre
// oluşur; Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/plan">) {
  return (
    <Suspense fallback={<IskeletDuzeni gruplar={DUZEN} />}>
      <Plan searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Plan({
  searchParams,
}: Pick<PageProps<"/program/plan">, "searchParams">) {
  const { sprint, hafta, tarih } = await searchParams;
  return <BaslangicPlaniEkrani sprint={sprint} hafta={hafta ?? tarih} />;
}
