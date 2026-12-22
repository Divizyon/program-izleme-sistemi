import type { Metadata } from "next";
import { Suspense } from "react";

import { IskeletDuzeni } from "@/components/EkranIskeleti";

import { AylikRaporEkrani } from "./_aylik/AylikRaporEkrani";

const DUZEN: React.ComponentProps<typeof IskeletDuzeni>["gruplar"] = [
  [{ kutular: [116] }],
  [{ kutular: [118, 118, 118, 118], izgara: "sm:grid-cols-2 lg:grid-cols-4" }],
  [{ kutular: [357, 357], izgara: "lg:grid-cols-[3fr_2fr]" }],
  [{ kutular: [377, 377, 377], izgara: "lg:grid-cols-[4fr_4fr_7fr]" }],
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
  return <AylikRaporEkrani ay={p.ay} sprint={p.sprint} />;
}
