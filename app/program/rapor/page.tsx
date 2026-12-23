import type { Metadata } from "next";
import { Suspense } from "react";

import { IskeletDuzeni } from "@/components/EkranIskeleti";

import { SprintRaporuEkrani } from "../../raporlar/_sprint/SprintRaporuEkrani";

const DUZEN: React.ComponentProps<typeof IskeletDuzeni>["gruplar"] = [
  [{ kutular: [51], duz: true }],
  [{ kutular: [171] }],
  [{ kutular: [436] }],
  [{ kutular: [276] }],
  [{ kutular: [507, 507], izgara: "lg:grid-cols-2" }],
  [{ kutular: [345] }],
];

export const metadata: Metadata = {
  title: "Program Raporu · Program İzleme Sistemi",
};

// Sprint (?sprint=) adresten okunur ve ekran oturuma bağlıdır; bu yüzden
// istek anında, Suspense içinde çizilir.
export default function Page(props: PageProps<"/program/rapor">) {
  return (
    <Suspense fallback={<IskeletDuzeni gruplar={DUZEN} />}>
      <Ekran searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Ekran({
  searchParams,
}: Pick<PageProps<"/program/rapor">, "searchParams">) {
  const p = await searchParams;
  return <SprintRaporuEkrani sprint={p.sprint} />;
}
