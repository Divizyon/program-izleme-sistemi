import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { ProgramIlerlemesiEkrani } from "@/features/program-ilerlemesi/ProgramIlerlemesiEkrani";

export const metadata: Metadata = {
  title: "Program İlerlemesi · Program İzleme Sistemi",
};

// Sprint seçimi adresten okunduğu için sayfa isteğe göre oluşur; Next.js 16 bu
// okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program/ilerleme">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="kartli-tablo" />}>
      <Ilerleme searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Ilerleme({
  searchParams,
}: Pick<PageProps<"/program/ilerleme">, "searchParams">) {
  return <ProgramIlerlemesiEkrani parametreler={await searchParams} />;
}
