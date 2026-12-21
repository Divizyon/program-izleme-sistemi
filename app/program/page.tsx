import type { Metadata } from "next";
import { Suspense } from "react";

import { EkranIskeleti } from "@/components/EkranIskeleti";

import { EkipListesiEkrani } from "@/features/ekip-listesi/EkipListesiEkrani";

export const metadata: Metadata = {
  title: "Ekipler · Program İzleme Sistemi",
};

// Program, sprint ve ekip seçimi adresten okunduğu için sayfa isteğe göre oluşur;
// Next.js 16 bu okumanın bir Suspense sınırı içinde olmasını ister.
export default function Page(props: PageProps<"/program">) {
  return (
    <Suspense fallback={<EkranIskeleti tur="kartli-tablo" />}>
      <Liste searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Liste({
  searchParams,
}: Pick<PageProps<"/program">, "searchParams">) {
  return <EkipListesiEkrani parametreler={await searchParams} />;
}
