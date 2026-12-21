import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { SprintRaporuEkrani } from "../_sprint/SprintRaporuEkrani";

export const metadata: Metadata = {
  title: "Sprint raporu · Raporlar · Program İzleme Sistemi",
};

// Sprint (?sprint=) adresten okunur ve ekran oturuma bağlıdır; bu yüzden
// istek anında, Suspense içinde çizilir.
export default function Page(props: PageProps<"/raporlar/sprint">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="tablo" />}>
      <Ekran searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Ekran({
  searchParams,
}: Pick<PageProps<"/raporlar/sprint">, "searchParams">) {
  const p = await searchParams;
  return <SprintRaporuEkrani sprint={p.sprint} ay={p.ay} />;
}
