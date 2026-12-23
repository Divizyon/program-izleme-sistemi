import type { Metadata } from "next";
import { Suspense } from "react";

import { IskeletDuzeni } from "@/components/EkranIskeleti";

import { AylikRaporEkrani } from "./_aylik/AylikRaporEkrani";

const DUZEN: React.ComponentProps<typeof IskeletDuzeni>["gruplar"] = [
  [{ kutular: [116] }],
  [{ kutular: [310, 310], izgara: "lg:grid-cols-[3fr_2fr]" }],
  [{ kutular: [377, 377], izgara: "xl:grid-cols-[2fr_3fr]" }],
];

export const metadata: Metadata = {
  title: "Raporlar · Program İzleme Sistemi",
};

// Ay (?ay=) adresten okunur ve ekran oturuma bağlıdır; bu yüzden istek
// anında, Suspense içinde çizilir.
export default function Page(props: PageProps<"/raporlar">) {
  return (
    <Suspense fallback={<IskeletDuzeni gruplar={DUZEN} />}>
      <Ekran searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Ekran({
  searchParams,
}: Pick<PageProps<"/raporlar">, "searchParams">) {
  const p = await searchParams;
  return <AylikRaporEkrani ay={p.ay} />;
}
